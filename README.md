# VrStatus — personal Equicord plugin

Personal Equicord plugin that keeps your Discord account in VR status while the client is running.

The VR-session implementation is based on [discord-vr-status by motaz-darawsha](https://github.com/motaz-darawsha/discord-vr-status), adapted for Equicord and its in-client OAuth flow.

## Install

Copy `index.tsx` and `native.ts` into `src/userplugins/vrStatus/` in your Equicord checkout, then build/reinstall Equicord and enable **VrStatus**.

## Connect

1. Open **VrStatus** in Equicord's plugin settings.
2. Click **Connect Meta**.
3. Complete authorization in the OAuth window embedded in Equicord.
4. The plugin handles the redirect automatically and starts the VR session.

Use **Disconnect Meta** to stop the session and erase locally saved OAuth tokens.

## Security and limitations

- OAuth authorization is presented using Equicord's `OAuth2AuthorizeModal`.
- OAuth access, refresh and session tokens are encrypted with Electron `safeStorage`.
- The plugin verifies that the authorized Discord account matches the account logged into Equicord.
- The VR session is refreshed every 60 seconds; logging out, switching accounts or disabling the plugin attempts to stop the remote session.
- The session bridge relies on Discord's undocumented `/users/@me/headless-sessions` endpoint and the `activities.write` OAuth scope. Discord can change or revoke this behavior at any time.

This is a personal plugin for your own Equicord installation.
