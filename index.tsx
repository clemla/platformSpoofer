/*
 * [PATCHED]
 * Equicord, a modification for Discord's desktop app
 * Platform Spoofer - ported from the standalone console script by _Dr1zzyx_ https://github.com/DeusDrizzyy/Discord-Platform-Spoofer
 * From discord preview discord server https://discord.com/channels/603970300668805120/1555688172850118767/1555688172850118767
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
// import { findByPropsLazy } from "@webpack";
// import { FluxDispatcher } from "@webpack/common";

// const IDENTIFY = 2;

// const PLATFORMS = {
//     windows: { label: "Windows (Discord Desktop)", browser: "Discord Client" },
//     web: { label: "Web (Discord Web)", browser: "Discord Web" },
//     android: { label: "Android (Discord Mobile)", browser: "Discord Android" },
//     ios: { label: "iOS (Discord Mobile)", browser: "Discord iOS" },
//     xbox: { label: "Xbox (Discord Console)", browser: "Discord Embedded" },
//     playstation: { label: "PlayStation (Discord Console)", browser: "Discord Embedded" },
//     vr: { label: "VR (Discord VR)", browser: "Discord VR" }
// } as const;

// type PlatformId = keyof typeof PLATFORMS;

// const Gateway = findByPropsLazy("getSocket");

// const settings = definePluginSettings({
//     platform: {
//         type: OptionType.SELECT,
//         description: "Which platform other users should see you on. Note: When set to VR, you may not always see the VR indicator on your own account. In my experience, the separate Platform Indicator plugin often shows it anyway. Other users should still see you as being on VR. These are personal observations and have not been fully verified, so behavior may vary.",
//         options: [
//             ...(Object.entries(PLATFORMS) as [PlatformId, typeof PLATFORMS[PlatformId]][]).map(([value, { label }]) => ({
//                 label,
//                 value,
//                 default: value === "android"
//             })),
//             { label: "Custom (use the browser string below)", value: "custom" }
//         ],
//         onChange: () => maybeReconnect()
//     },
//     customBrowser: {
//         type: OptionType.STRING,
//         description: "Browser string sent when the platform is set to Custom",
//         default: "Discord Android",
//         onChange: () => maybeReconnect()
//     },
//     reconnectOnChange: {
//         type: OptionType.BOOLEAN,
//         description: "Automatically reconnect to the gateway when you change a setting (required for it to take effect)",
//         default: true
//     },
//     logChanges: {
//         type: OptionType.BOOLEAN,
//         description: "Log spoofing activity to the console",
//         default: false
//     }
// });

// let patchedSocket: any = null;
// let originalSend: ((...args: any[]) => any) | null = null;

// function log(...args: any[]) {
//     if (settings.store.logChanges) console.log("[PlatformSpoofer]", ...args);
// }

// function getBrowser(): string {
//     const { platform, customBrowser } = settings.store;
//     if (platform === "custom") return customBrowser?.trim() || PLATFORMS.windows.browser;
//     return PLATFORMS[platform as PlatformId]?.browser ?? PLATFORMS.windows.browser;
// }

// function patchSocket() {
//     let socket: any;
//     try {
//         socket = Gateway.getSocket();
//     } catch {
//         return false;
//     }

//     if (!socket || typeof socket.send !== "function") return false;
//     if (patchedSocket === socket) return true;

//     unpatchSocket();

//     const orig = socket.send;
//     originalSend = orig;
//     patchedSocket = socket;

//     socket.send = function (this: any, op: number, data: any, ...args: any[]) {
//         if (op === IDENTIFY && data?.properties) {
//             const browser = getBrowser();

//             if (data.properties.browser !== browser) {
//                 data = { ...data, properties: { ...data.properties, browser } };
//                 log("Spoofed IDENTIFY browser as", browser);
//             }
//         }

//         return Reflect.apply(orig, this, [op, data, ...args]);
//     };

//     log("Gateway socket patched");
//     return true;
// }

// function unpatchSocket() {
//     if (patchedSocket && originalSend) {
//         try {
//             patchedSocket.send = originalSend;
//         } catch { }
//     }

//     patchedSocket = null;
//     originalSend = null;
// }

// function reconnect() {
//     let socket: any;
//     try {
//         socket = Gateway.getSocket();
//     } catch {
//         return false;
//     }

//     if (!socket) return false;

//     socket.sessionId = null;
//     socket.seq = 0;

//     const ws: WebSocket | undefined = socket.webSocket;
//     if (ws && ws.readyState < WebSocket.CLOSING) {
//         ws.close(1000);
//         return true;
//     }

//     return false;
// }

// function maybeReconnect() {
//     if (!settings.store.reconnectOnChange) return;
//     patchSocket();
//     reconnect();
// }

// // The gateway socket object can be recreated, so re-apply the patch whenever a connection opens.
// const onConnectionOpen = () => patchSocket();

export default definePlugin({
    name: "PlatformSpoofer",
    // description: "Spoof the platform (Desktop, Web, Android, iOS, Xbox, PlayStation, VR) other users see you on. Keep your status set to Online.",
    description: "[PATCHED] The plugin currently doesn't work and makes your fully log-out.",
    authors: [{ name: "_Dr1zzyx_", id: 515893584420143125n }, { name: "clem.la", id: 868170669412745216n }],
    // settings,

    start() {
        // FluxDispatcher.subscribe("CONNECTION_OPEN", onConnectionOpen);

        // if (patchSocket()) reconnect();
    },

    stop() {
        // FluxDispatcher.unsubscribe("CONNECTION_OPEN", onConnectionOpen);

        // unpatchSocket();
        // reconnect(); // reconnect so your real platform is restored
    }
});
