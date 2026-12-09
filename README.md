# Platform Spoofer

<badge>DISABLED — PATCHED</badge>

**Platform Spoofer has been patched and is permanently disabled in this repository.**

The plugin no longer modifies Discord Gateway IDENTIFY properties or changes the platform shown to other users. Its previous spoofing implementation has been removed.

When the plugin starts, it invalidates the current Gateway session and closes the active WebSocket (if one exists). Discord then reconnects with a fresh session and reports the real client platform.

This repository is retained as a disabled placeholder. Enabling platform spoofing is intentionally not supported.
