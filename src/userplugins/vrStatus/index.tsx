/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vencord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { EquicordDevs } from "@utils/constants";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { FluxDispatcher, UserStore, showToast } from "@webpack/common";

const Native = VencordNative.pluginHelpers.VrStatus as PluginNative<typeof import("./native")>;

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
        console.error("[VrStatus]", error);
        notify(`VR status: ${(error as Error).message || error}`, true);
    }
}

const settings = definePluginSettings({
    connectMeta: {
        type: OptionType.BOOLEAN,
        description: "Authorize Meta/Discord OAuth for the Discord account currently logged in. Turn on, complete authorization in the browser, then paste the redirect URL below.",
        default: false,
        onChange: async value => {
            if (!value) return;
            try {
                const userId = currentUserId();
                if (!userId) throw new Error("Log into Discord first.");
                await Native.beginLogin(userId);
                notify("Meta authorization opened in your browser. Paste the final oculus.com redirect URL in the field below.");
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
    },
    oauthRedirectUrl: {
        type: OptionType.STRING,
        description: "Paste the complete URL you were redirected to after approving the Meta/Discord authorization.",
        default: "",
        onChange: async value => {
            const url = value.trim();
            if (!url) return;
            try {
                const userId = currentUserId();
                if (!userId) throw new Error("No Discord account is currently logged in.");
                await Native.completeLogin(url, userId);
                settings.store.oauthRedirectUrl = "";
                settings.store.connectMeta = false;
                notify("VR status connected. Your account should now show VR.");
            } catch (error) {
                notify(`VR OAuth failed: ${(error as Error).message || error}`, true);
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
