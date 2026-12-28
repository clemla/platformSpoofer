/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vencord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { OptionType } from "@utils/types";

import { connectMeta, disconnectMeta } from "./index";

function VrStatusControls() {
    return (
        <div
            style={{
                padding: 16,
                borderRadius: 8,
                border: "1px solid var(--border-subtle)",
                background: "var(--background-secondary)",
                display: "flex",
                flexDirection: "column",
                gap: 14
            }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                    style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        display: "grid",
                        placeItems: "center",
                        background: "var(--background-tertiary)",
                        color: "var(--header-primary)",
                        fontSize: 20
                    }}
                >
                    ◈
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <div style={{ color: "var(--header-primary)", fontWeight: 600 }}>
                        Meta account
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: 12 }}>
                        Link your account to enable Discord VR status.
                    </div>
                </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Button onClick={connectMeta}>
                    Connect Meta
                </Button>
                <Button variant="dangerSecondary" onClick={disconnectMeta}>
                    Disconnect
                </Button>
            </div>

            <div
                style={{
                    borderTop: "1px solid var(--border-subtle)",
                    paddingTop: 10,
                    color: "var(--text-muted)",
                    fontSize: 12,
                    lineHeight: 1.4
                }}
            >
                Based on{" "}
                <a
                    href="https://github.com/motaz-darawsha/discord-vr-status"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "var(--text-link)" }}
                >
                    discord-vr-status by motaz-darawsha
                </a>.
            </div>
        </div>
    );
}

export const settings = definePluginSettings({
    vrStatusControls: {
        type: OptionType.COMPONENT,
        description: "Connect or disconnect your Meta account.",
        component: VrStatusControls
    }
});
