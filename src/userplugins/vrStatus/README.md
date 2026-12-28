# VrStatus — personal Equicord plugin

Adds the Discord VR badge to the **currently logged-in personal account** by creating a Meta-authorized Discord headless session. It does not create a bot or change the Gateway IDENTIFY platform.

## Install into an Equicord source checkout

1. Copy this `src/userplugins/vrStatus` folder into your Equicord checkout at `src/userplugins/vrStatus`.
2. Build/reinstall Equicord using your usual build process.
3. Enable **VrStatus** in Equicord's Plugins settings and restart if requested.
4. In VrStatus settings, enable **Connect Meta**. Your browser opens the Discord OAuth page.
5. Approve the authorization, copy the full URL from the final `oculus.com/oauth_account_linking/login_redirect` page (even if that page itself displays an error), and paste it into **OAuth Redirect URL**.

The plugin verifies the OAuth identity against the Discord user ID currently logged into Equicord before saving or starting a VR session. If you switch Discord accounts, the previous headless session is stopped and the plugin only starts for a matching authorized account.

## Behavior

- OAuth uses PKCE and the Meta Discord application ID used by the upstream `discord-vr-status` project.
- Access/refresh/session tokens are encrypted with Electron `safeStorage` and saved in Equicord's user-data directory.
- The VR session is refreshed every 60 seconds. The upstream project documents a 10-second minimum; this plugin deliberately uses 60 seconds.
- Disabling/stopping the plugin or logging out attempts to delete the headless session.
- Disconnecting/revoking OAuth is not the same as simply disabling the plugin; use the OAuth connections page in Discord if you also want to revoke the grant.

## Notes

This relies on Discord's undocumented `/users/@me/headless-sessions` endpoint and the private `activities.write` scope. Discord can change or revoke this behavior at any time. It is intended for your own account and your own local Equicord installation. Never share the encrypted token file or OAuth redirect URL.
