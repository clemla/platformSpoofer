/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vencord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Personal Meta/Discord VR headless-session bridge.
 */

import { app, safeStorage, shell, type IpcMainInvokeEvent } from "electron";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const API = "https://discord.com/api/v10";
const CLIENT_ID = "1417273808645259344";
const REDIRECT_URI = "https://oculus.com/oauth_account_linking/login_redirect";
const AUTHORIZE_URL = "https://discord.com/oauth2/authorize";
const SCOPES = ["identify", "activities.read", "activities.write"];
const INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

type Tokens = {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
    sessionToken: string | null;
    discordUserId: string;
};

type PendingLogin = {
    verifier: string;
    state: string;
    discordUserId: string;
    createdAt: number;
};

let pendingLogin: PendingLogin | null = null;
let tokens: Tokens | null = null;
let activeUserId: string | null = null;
let keepAlive: ReturnType<typeof setInterval> | null = null;
let busy = false;

function assertSender(event: IpcMainInvokeEvent) {
    if (event.sender.isDestroyed()) throw new Error("Equicord window is no longer available.");
}

function authFile() {
    return join(app.getPath("userData"), "vr-status-auth.bin");
}

async function saveTokens() {
    if (!tokens) return;
    if (!safeStorage.isEncryptionAvailable()) throw new Error("OS secure storage is unavailable; refusing to save OAuth tokens in plaintext.");
    const dir = app.getPath("userData");
    await mkdir(dir, { recursive: true });
    const encrypted = safeStorage.encryptString(JSON.stringify(tokens));
    await writeFile(authFile(), encrypted, { mode: 0o600 });
}

async function loadTokens(): Promise<Tokens | null> {
    if (tokens) return tokens;
    try {
        if (!safeStorage.isEncryptionAvailable()) throw new Error("OS secure storage is unavailable.");
        const encrypted = await readFile(authFile());
        const value = JSON.parse(safeStorage.decryptString(encrypted));
        if (typeof value?.accessToken !== "string" || typeof value?.refreshToken !== "string" || typeof value?.discordUserId !== "string") return null;
        tokens = value as Tokens;
        return tokens;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
    }
}

async function request(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("Accept")) headers.set("Accept", "application/json");
    if (!headers.has("User-Agent")) headers.set("User-Agent", "Equicord VrStatus (personal plugin)");
    const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers
    });
    if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new Error(`Discord API ${response.status}: ${body.slice(0, 300) || response.statusText}`);
    }
    return response.status === 204 ? null : response.json();
}

async function verifyAccount(accessToken: string, expectedId: string) {
    const me = await request(`${API}/users/@me`, { headers: { Authorization: `Bearer ${accessToken}` } }) as { id?: string };
    if (me?.id !== expectedId) throw new Error("The Meta OAuth login belongs to a different Discord account. Disconnect and authorize the account currently open in Equicord.");
}

async function refreshAccessToken() {
    if (!tokens) throw new Error("Not connected to Meta.");
    if (tokens.expiresAt > Date.now() + 5 * 60_000) return;
    const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: tokens.refreshToken,
        client_id: CLIENT_ID
    });
    const response = await request(`${API}/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
    }) as { access_token?: string; refresh_token?: string; expires_in?: number };
    if (!response.access_token || !response.refresh_token) throw new Error("Discord returned an incomplete OAuth refresh response.");
    tokens.accessToken = response.access_token;
    tokens.refreshToken = response.refresh_token;
    tokens.expiresAt = Date.now() + (Number(response.expires_in) || 3600) * 1000;
    await saveTokens();
}

async function createOrRefreshSession() {
    if (!tokens) throw new Error("Not authenticated.");
    await refreshAccessToken();
    await verifyAccount(tokens.accessToken, tokens.discordUserId);
    const payload: Record<string, unknown> = {
        activities: [{ application_id: CLIENT_ID, name: "~~", type: 6, platform: "meta_quest" }]
    };
    if (tokens.sessionToken) payload.token = tokens.sessionToken;
    const result = await request(`${API}/users/@me/headless-sessions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokens.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    }) as { token?: string } | null;
    if (result?.token) {
        tokens.sessionToken = result.token;
        await saveTokens();
    }
}

async function stopSession(deleteRemote: boolean) {
    if (keepAlive) clearInterval(keepAlive);
    keepAlive = null;
    const old = tokens;
    if (deleteRemote && old?.sessionToken) {
        try {
            await refreshAccessToken();
            await request(`${API}/users/@me/headless-sessions/delete`, {
                method: "POST",
                headers: { Authorization: `Bearer ${tokens!.accessToken}`, "Content-Type": "application/json" },
                body: JSON.stringify({ token: old.sessionToken })
            });
        } catch { /* Discord will expire an orphaned headless session. */ }
    }
    if (tokens) {
        tokens.sessionToken = null;
        await saveTokens().catch(() => undefined);
    }
    activeUserId = null;
}

async function tick() {
    if (busy || !tokens || !activeUserId) return;
    busy = true;
    try {
        await createOrRefreshSession();
    } catch (error) {
        console.error("[VrStatus]", error);
        const message = String((error as Error).message || error);
        if (/invalid_grant|401|403/i.test(message)) {
            await stopSession(false);
        }
    } finally {
        busy = false;
    }
}

export async function beginLogin(event: IpcMainInvokeEvent, discordUserId: string) {
    assertSender(event);
    if (!/^\d{17,20}$/.test(discordUserId)) throw new Error("No Discord account is currently logged in.");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const state = randomBytes(16).toString("base64url");
    pendingLogin = { verifier, state, discordUserId, createdAt: Date.now() };
    const url = new URL(AUTHORIZE_URL);
    url.searchParams.set("client_id", CLIENT_ID);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("redirect_uri", REDIRECT_URI);
    url.searchParams.set("scope", SCOPES.join(" "));
    url.searchParams.set("state", state);
    url.searchParams.set("code_challenge", challenge);
    url.searchParams.set("code_challenge_method", "S256");
    await shell.openExternal(url.toString());
    return { opened: true };
}

export async function completeLogin(event: IpcMainInvokeEvent, redirectUrl: string, currentDiscordUserId: string) {
    assertSender(event);
    const pending = pendingLogin;
    pendingLogin = null;
    if (!pending || Date.now() - pending.createdAt > 10 * 60_000) throw new Error("OAuth login expired. Start the connection again.");
    if (pending.discordUserId !== currentDiscordUserId) throw new Error("The Discord account changed during OAuth. Start again.");
    const redirect = new URL(redirectUrl);
    const code = redirect.searchParams.get("code");
    const state = redirect.searchParams.get("state");
    if (!code) throw new Error("The redirect URL does not contain an OAuth code.");
    if (state && state !== pending.state) throw new Error("OAuth state mismatch. Start again.");
    const body = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
        client_id: CLIENT_ID,
        code_verifier: pending.verifier
    });
    const response = await request(`${API}/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
    }) as { access_token?: string; refresh_token?: string; expires_in?: number };
    if (!response.access_token || !response.refresh_token) throw new Error("Discord returned an incomplete OAuth token response.");
    await verifyAccount(response.access_token, currentDiscordUserId);
    tokens = {
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        expiresAt: Date.now() + (Number(response.expires_in) || 3600) * 1000,
        sessionToken: null,
        discordUserId: currentDiscordUserId
    };
    await saveTokens();
    await startForAccount(currentDiscordUserId);
    return { connected: true };
}

async function startForAccount(userId: string) {
    if (tokens && tokens.discordUserId !== userId) await stopSession(true);
    const loaded = await loadTokens();
    if (!loaded || loaded.discordUserId !== userId) return { connected: false };
    activeUserId = userId;
    try {
        await createOrRefreshSession();
    } catch (error) {
        activeUserId = null;
        throw error;
    }
    if (!keepAlive) {
        keepAlive = setInterval(() => void tick(), INTERVAL_MS);
        keepAlive.unref?.();
    }
    return { connected: true };
}

export async function syncAccount(event: IpcMainInvokeEvent, userId: string | null) {
    assertSender(event);
    if (!userId) {
        await stopSession(true);
        return { connected: false };
    }
    return startForAccount(userId);
}

export async function getStatus(event: IpcMainInvokeEvent, userId: string | null) {
    assertSender(event);
    const loaded = await loadTokens();
    return {
        connected: Boolean(loaded && userId && loaded.discordUserId === userId),
        sessionActive: Boolean(keepAlive && activeUserId === userId)
    };
}

export async function disconnect(event: IpcMainInvokeEvent) {
    assertSender(event);
    await stopSession(true);
    tokens = null;
    pendingLogin = null;
    const { unlink } = await import("node:fs/promises");
    await unlink(authFile()).catch(() => undefined);
    return { connected: false };
}
