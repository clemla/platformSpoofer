/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vencord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { PluginNative } from "@utils/types";
import { FluxDispatcher, OAuth2AuthorizeModal, openModal, UserStore, showToast } from "@webpack/common";

const Native = VencordNative.pluginHelpers.VrStatus as PluginNative<typeof import("./native")>;

const CLIENT_ID = "1417273808645259344";
const REDIRECT_URI = "https://oculus.com/oauth_account_linking/login_redirect";
const SCOPES = ["identify", "activities.read", "activities.write"];

let lastUserId: string | null | undefined;
let accountSyncTimer: ReturnType<typeof setTimeout> | null = null;

function currentUserId() {
    return UserStore.getCurrentUser()?.id ?? null;
}

function notify(text: string, critical = false) {
    showToast({ text, variant: critical ? "critical" : "success" });
}

async function connectMeta() {
    try {
        const userId = currentUserId();
        if (!userId) throw new Error("Log into Discord first.");

        const { codeChallenge } = await Native.beginLogin(userId);
        openModal(props => (
            <OAuth2AuthorizeModal
                {...props}
                scopes={SCOPES}
                responseType="code"
                redirectUri={REDIRECT_URI}
                permissions={0n}
                clientId={CLIENT_ID}
                codeChallenge={codeChallenge}
                codeChallengeMethod="S256"
                cancelCompletesFlow={false}
                callback={async ({ location }: { location?: string; }) => {
                    if (!location) return;

                    try {
                        const currentId = currentUserId();
                        if (!currentId) throw new Error("No Discord account is currently logged in.");
                        const result = await Native.completeLogin(location, currentId);
                        if ("error" in result && result.error) throw new Error(result.error);
                        if (!result?.connected) throw new Error("Could not establish the VR session.");
                        notify("VR status connected.");
                    } catch (error) {
                        notify(`VR connection failed: ${(error as Error).message || error}`, true);
                    }
                }}
            />
        ));
    } catch (error) {
        notify(`VR connection failed: ${(error as Error).message || error}`, true);
    }
}

async function disconnectMeta() {
    try {
        await Native.disconnect();
        notify("Meta connection and local tokens removed.");
    } catch (error) {
        notify(`VR disconnect failed: ${(error as Error).message || error}`, true);
    }
}

function VrStatusSettings() {
    return (
        <div>
            <div style={{ marginBottom: 12 }}>
                VR status based on <a href="https://github.com/motaz-darawsha/discord-vr-status" target="_blank" rel="noreferrer">discord-vr-status by motaz-darawsha</a>.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={connectMeta} style={{ backgroundColor: "var(--button-filled-brand-background)", color: "var(--white-500)", border: 0, borderRadius: 4, padding: "8px 16px", cursor: "pointer", fontWeight: 500 }}>Connect Meta</button>
                <button type="button" onClick={disconnectMeta} style={{ backgroundColor: "var(--button-secondary-background)", color: "var(--text-normal)", border: 0, borderRadius: 4, padding: "8px 16px", cursor: "pointer", fontWeight: 500 }}>Disconnect Meta</button>
            </div>
        </div>
    );
}

async function syncAccount() {
    const userId = currentUserId();
    if (userId === lastUserId) return;
    lastUserId = userId;
    try {
        await Native.syncAccount(userId);
    } catch {
        lastUserId = undefined;
        notify("Could not synchronize the VR session.", true);
    }
}

export default definePlugin({
    name: "VrStatus",
    description: "Keeps your personal Discord account in VR status while this Equicord client is connected.",
    authors: [{ name: "clem.la", id: 868170669412745216n }],
    settingsAboutComponent: VrStatusSettings,

    start() {
        lastUserId = undefined;
        void syncAccount();
        FluxDispatcher.subscribe("CONNECTION_OPEN", syncAccount);
        FluxDispatcher.subscribe("LOGOUT", syncAccount);
        accountSyncTimer = setInterval(() => void syncAccount(), 15_000);
    },

    stop() {
        FluxDispatcher.unsubscribe("CONNECTION_OPEN", syncAccount);
        FluxDispatcher.unsubscribe("LOGOUT", syncAccount);
        if (accountSyncTimer) clearInterval(accountSyncTimer);
        accountSyncTimer = null;
        void Native.syncAccount(null).catch(() => undefined);
    }
});
