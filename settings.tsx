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
        <div>
            <div style={{ marginBottom: 12 }}>
                Based on <a href="https://github.com/motaz-darawsha/discord-vr-status" target="_blank" rel="noreferrer">discord-vr-status by motaz-darawsha</a>.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={connectMeta}>Connect Meta</Button>
                <Button onClick={disconnectMeta}>Disconnect Meta</Button>
            </div>
        </div>
    );
}

export const settings = definePluginSettings({
    vrStatusControls: {
        type: OptionType.COMPONENT,
        description: "Manage your Meta account connection and VR status.",
        component: VrStatusControls
    }
});
