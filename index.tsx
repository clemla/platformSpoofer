/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vencord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { PluginNative } from "@utils/types";
import { settings } from "./settings";
import { FluxDispatcher, OAuth2AuthorizeModal, openModal, UserStore, showToast } from "@webpack/common";

const Native = VencordNative.pluginHelpers.VrStatus as PluginNative<typeof import("./native")>;

const CLIENT_ID = "1417273808645259344";
const REDIRECT_URI = "https://oculus.com/oauth_account_linking/login_redirect";
const SCOPES = ["identify", "activities.read", "activities.write"];

let lastUserId: string | null | undefined;
let accountSyncTimer: ReturnType<typeof setInterval> | null = null;
let startupSyncTimer: ReturnType<typeof setTimeout> | null = null;
let syncInProgress = false;

function currentUserId() {
    return UserStore.getCurrentUser()?.id ?? null;
}

function notify(text: string, critical = false) {
    showToast({ text, variant: critical ? "critical" : "success" });
}

export async function connectMeta() {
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

export async function disconnectMeta() {
    try {
        await Native.disconnect();
        notify("Meta connection and local tokens removed.");
    } catch (error) {
        notify(`VR disconnect failed: ${(error as Error).message || error}`, true);
    }
}

async function syncAccount() {
    if (syncInProgress) return;

    const userId = currentUserId();
    if (userId === lastUserId) return;

    syncInProgress = true;
    try {
        const result = await Native.syncAccount(userId);

        // Only cache the account after the native side confirms the sync.
        // A missing token or a transient startup failure must remain retryable.
        if (userId && !result?.connected) return;

        lastUserId = userId;
    } catch (error) {
        lastUserId = undefined;
        const message = (error as Error)?.message || String(error);
        notify(`Could not synchronize the VR session: ${message}`, true);
    } finally {
        syncInProgress = false;
    }
}

export default definePlugin({
    name: "VrStatus",
    description: "Keeps your personal Discord account in VR status while this Equicord client is connected.",
    authors: [{ name: "clem.la", id: 868170669412745216n }],
    settings,

    start() {
        lastUserId = undefined;

        // WebpackReady does not guarantee that Discord's account/session stores
        // are fully hydrated. Delay the first attempt and keep retrying until
        // the native side confirms that the saved session is active.
        startupSyncTimer = setTimeout(() => void syncAccount(), 3_500);
        FluxDispatcher.subscribe("CONNECTION_OPEN", syncAccount);
        FluxDispatcher.subscribe("LOGOUT", syncAccount);
        accountSyncTimer = setInterval(() => void syncAccount(), 15_000);
    },

    stop() {
        FluxDispatcher.unsubscribe("CONNECTION_OPEN", syncAccount);
        FluxDispatcher.unsubscribe("LOGOUT", syncAccount);
        if (accountSyncTimer) clearInterval(accountSyncTimer);
        if (startupSyncTimer) clearTimeout(startupSyncTimer);
        accountSyncTimer = null;
        startupSyncTimer = null;
        syncInProgress = false;
        void Native.syncAccount(null).catch(() => undefined);
    }
});
