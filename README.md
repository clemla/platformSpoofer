# Personal Equicord plugins

This repository contains two separate things:

- The original `PlatformSpoofer` placeholder at the root remains disabled. It does not patch Gateway IDENTIFY.
- `src/userplugins/vrStatus` is a separate **personal Equicord plugin** that uses Meta OAuth and Discord headless sessions to show the logged-in account as VR.

## Install VrStatus

Copy `src/userplugins/vrStatus` into the same path in your Equicord source checkout, build Equicord, then enable **VrStatus** in the plugin settings.

See [the plugin README](src/userplugins/vrStatus/README.md) for the OAuth setup and behavior.

The VR feature relies on Discord's undocumented headless-session endpoint and private OAuth scope. It is intended for your own account and local Equicord installation.
