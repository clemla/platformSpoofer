# VrStatus — personal Equicord plugin

This repository is the source folder for the personal **VrStatus** Equicord plugin.

## Install

Copy these two files into your Equicord checkout under `src/userplugins/vrStatus/`:

- `index.tsx`
- `native.ts`

Then build/reinstall Equicord and enable **VrStatus** in the Plugins settings.

## OAuth setup

1. Enable **Connect Meta** in VrStatus settings. The Discord OAuth page opens in your browser.
2. Approve the authorization.
3. Copy the full final URL from `oculus.com/oauth_account_linking/login_redirect` and paste it into **OAuth Redirect URL**.
4. The plugin verifies that the OAuth account is the same Discord user currently logged into Equicord.

## Behavior

- OAuth uses PKCE and the Meta Discord application ID used by the upstream `discord-vr-status` project.
- Access, refresh and session tokens are encrypted with Electron `safeStorage`.
- The VR session is refreshed every 60 seconds.
- Logging out, switching accounts or disabling the plugin attempts to stop the remote headless session.
- Use **Disconnect Meta** to stop the session and erase locally saved tokens.

## Important

This relies on Discord's undocumented `/users/@me/headless-sessions` endpoint and the private `activities.write` OAuth scope. Discord can change or revoke this behavior at any time. It is intended for your own account and local Equicord installation.
