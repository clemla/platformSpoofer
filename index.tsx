/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vencord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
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

async function syncAccount() {
    const userId = currentUserId();
    if (userId === lastUserId) return;
    lastUserId = userId;
    try {
        await Native.syncAccount(userId);
    } catch (error) {
        lastUserId = undefined;
        console.error("[VrStatus]", error);
        notify(`VR status: ${(error as Error).message || error}`, true);
    }
}

const settings = definePluginSettings({
    connectMeta: {
        type: OptionType.BOOLEAN,
        description: "Authorize Meta/Discord OAuth inside the Equicord client.",
        default: false,
        onChange: async value => {
            if (!value) return;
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
                            if (!location) {
                                settings.store.connectMeta = false;
                                return;
                            }

                            try {
                                const currentId = currentUserId();
                                if (!currentId) throw new Error("No Discord account is currently logged in.");
                                const result = await Native.completeLogin(location, currentId);
                                if ("error" in result && result.error) throw new Error(result.error);
                                if (!result?.connected) throw new Error("The native process did not confirm the connection.");
                                settings.store.connectMeta = false;
                                notify("VR status connected. Your account should now show VR.");
                            } catch (error) {
                                settings.store.connectMeta = false;
                                const message = (error as Error).message || String(error);
                                console.error("[VrStatus] OAuth completion failed:", error);
                                window.alert(`VR OAuth failed\\n\\n${message}`);
                            }
                        }}
                    />
                ));
            } catch (error) {
                settings.store.connectMeta = false;
                notify(`VR status: ${(error as Error).message || error}`, true);
            }
        }
    },
    disconnectMeta: {
        type: OptionType.BOOLEAN,
        description: "Stop the VR session and erase the locally saved OAuth tokens.",
        default: false,
        onChange: async value => {
            if (!value) return;
            try {
                await Native.disconnect();
                notify("Meta connection and local tokens removed.");
            } catch (error) {
                notify("VR disconnect failed: " + ((error as Error).message || error), true);
            } finally {
                settings.store.disconnectMeta = false;
            }
        }
    }
});

export default definePlugin({
    name: "VrStatus",
    description: "Keeps your personal Discord account in VR status while this Equicord client is connected.",
    authors: [{ name: "clem.la", id: 868170669412745216n }],
    settings,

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
        void Native.syncAccount(null).catch(console.error);
    }
});
