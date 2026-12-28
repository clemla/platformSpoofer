# VrStatus

<p align="center">
  <img src="https://img.shields.io/badge/Equicord-User%20Plugin-7c3aed?style=for-the-badge" alt="Equicord user plugin">
  <img src="https://img.shields.io/badge/Platform-Discord%20Desktop-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord Desktop">
  <img src="https://img.shields.io/badge/License-GPL--3.0--or--later-blue?style=for-the-badge" alt="GPL-3.0-or-later">
</p>

A private user plugin that keeps your **personal Discord account** in VR status while your Equicord or Vencord client is running.

The VR-session implementation is based on [discord-vr-status by motaz-darawsha](https://github.com/motaz-darawsha/discord-vr-status), adapted for Equicord/Vencord and their in-client OAuth flow.

## Features

- Connect your Meta account through the OAuth authorization window inside Discord.
- Set your personal Discord account to VR status while the client is running.
- Automatically synchronize when your Discord account changes.
- Disconnect at any time and remove locally stored Meta session tokens.
- Native Equicord settings controls, including a danger-styled disconnect button.

## Requirements

- A **custom Equicord or Vencord build** compiled from source. Official prebuilt clients do not include this private plugin.
- Discord Desktop (the plugin uses native plugin helpers).
- Git, to clone the plugin repository.

## Installation

From your Equicord or Vencord source checkout, clone this repository directly into `src/userplugins/`:

```bash
git clone https://github.com/clemla/platformSpoofer.git
```

If `src/userplugins/` does not exist yet, create it first. Then build your custom client using the official instructions:

- [Equicord — Installing custom plugins](https://docs.equicord.org/installing/custom-plugin/)
- [Equicord — Building from source](https://docs.equicord.org/installing/)
- [Vencord — Installing custom plugins](https://docs.vencord.dev/installing/custom-plugins/)
- [Vencord — Installing from source](https://docs.vencord.dev/installing/)

No additional plugin installer is required. Once your custom build is installed and running, enable **VrStatus** in the Plugins settings.

## Connecting

1. Open the **VrStatus** settings.
2. Select **Connect Meta**.
3. Complete the authorization in the OAuth window opened inside the client.
4. The plugin handles the redirect and starts the VR session.

Use **Disconnect** to end the session and delete the locally stored OAuth tokens.

## Keeping it up to date

Git does not automatically update a cloned user plugin when you update Equicord or Vencord.

[**Equicord Updater**](https://github.com/clemla/equicord-updater) can help manage both: it checks for updates to your mod source and configured user-plugin repositories, then builds and injects when changes are detected.

Add this repository to the updater's `plugins` list in `config.json`:

```json
{
  "repository": "https://github.com/Equicord/Equicord",
  "plugins": [
    "https://github.com/clemla/platformSpoofer"
  ]
}
```

See the [Equicord Updater README](https://github.com/clemla/equicord-updater#readme) for its setup and commands. It is optional; you can also update the plugin and rebuild your client manually.

## Security and limitations

- OAuth authorization is handled by the client's built-in `OAuth2AuthorizeModal`; no separate browser-based login flow is used by the plugin.
- OAuth access, refresh and session tokens are encrypted using Electron `safeStorage`.
- The plugin checks that the authorized Discord account matches the account currently logged into the client.
- The VR session is refreshed periodically. Logging out, switching accounts or disabling the plugin attempts to stop the remote session.
- The session bridge relies on Discord's undocumented `/users/@me/headless-sessions` endpoint and the `activities.write` OAuth scope. Discord may change or revoke this behavior at any time.

This project is an independent, personal user plugin. It is not affiliated with or endorsed by Discord, Meta, Equicord or Vencord.
