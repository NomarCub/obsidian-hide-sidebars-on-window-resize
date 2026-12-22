import { type App, PluginSettingTab, type SettingDefinitionItem } from "obsidian";

import type HideSidebarsOnWindowResizePlugin from "./main.ts";

export interface HideSidebarsOnWindowResizeSettings {
    manageLeftSidebar: boolean;
    manageRightSidebar: boolean;
    leftMinWidth: number;
    rightMinWidth: number;
    showSidebarsBack: boolean;
    reopenManuallyCollapsedSidebars: boolean;
    hideRightEditorPanes: boolean;
    rightEditorHideBelow: number;
}

export const DEFAULT_SETTINGS: HideSidebarsOnWindowResizeSettings = {
    manageLeftSidebar: true,
    manageRightSidebar: true,
    leftMinWidth: 1_400,
    rightMinWidth: 1_100,
    showSidebarsBack: true,
    reopenManuallyCollapsedSidebars: false,
    hideRightEditorPanes: false,
    rightEditorHideBelow: 1_700,
};

export class SettingsTab extends PluginSettingTab {
    override plugin: HideSidebarsOnWindowResizePlugin;

    constructor(app: App, plugin: HideSidebarsOnWindowResizePlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    override async setControlValue(key: string, value: unknown): Promise<void> {
        await super.setControlValue(key, value);
        this.plugin.refreshSidebars();
    }

    override getSettingDefinitions(): SettingDefinitionItem<keyof HideSidebarsOnWindowResizeSettings>[] {
        return [
            {
                type: "group",
                heading: "Main editor splits",
                items: [
                    {
                        name: "Hide right-hand editor splits in narrow windows",
                        desc: "Keep the left main note pane visible. Tabs in the right-hand split stay open and return when the window widens.",
                        control: {
                            type: "toggle",
                            key: "hideRightEditorPanes",
                            defaultValue: DEFAULT_SETTINGS.hideRightEditorPanes,
                        },
                    },
                    {
                        name: "Hide right-hand editor splits below window width",
                        desc: "Window width in pixels. This affects the main note area, separately from the right sidebar.",
                        control: {
                            type: "number",
                            key: "rightEditorHideBelow",
                            defaultValue: DEFAULT_SETTINGS.rightEditorHideBelow,
                            validate: (value) =>
                                Number.isFinite(value) && value > 0
                                    ? undefined
                                    : "Enter a positive width in pixels",
                        },
                    },
                ],
            },
            {
                name: "Automatically manage the left sidebar",
                desc: "Disable to leave the left sidebar unchanged when the window is resized",
                control: {
                    type: "toggle",
                    key: "manageLeftSidebar",
                    defaultValue: DEFAULT_SETTINGS.manageLeftSidebar,
                },
            },
            {
                name: "Automatically manage the right sidebar",
                desc: "Disable to leave the right sidebar unchanged when the window is resized",
                control: {
                    type: "toggle",
                    key: "manageRightSidebar",
                    defaultValue: DEFAULT_SETTINGS.manageRightSidebar,
                },
            },
            {
                name: "Hide the left sidebar when the window is this narrow",
                desc: "Increase this to hide the left sidebar sooner; decrease it to delay hiding",
                control: {
                    type: "number",
                    key: "leftMinWidth",
                    defaultValue: DEFAULT_SETTINGS.leftMinWidth,
                },
            },
            {
                name: "Hide the right sidebar when the window is this narrow",
                desc: "Increase this to hide the right sidebar sooner; decrease it to delay hiding",
                control: {
                    type: "number",
                    key: "rightMinWidth",
                    defaultValue: DEFAULT_SETTINGS.rightMinWidth,
                },
            },
            {
                name: "Show sidebars back when window becomes wide again",
                desc: "Sidebars remain hidden if option is disabled",
                control: {
                    type: "toggle",
                    key: "showSidebarsBack",
                    defaultValue: DEFAULT_SETTINGS.showSidebarsBack,
                },
            },
            {
                name: "Reopen manually collapsed sidebars",
                desc: "Also reopen sidebars you collapsed yourself when the window gets wide enough",
                control: {
                    type: "toggle",
                    key: "reopenManuallyCollapsedSidebars",
                    defaultValue: DEFAULT_SETTINGS.reopenManuallyCollapsedSidebars,
                },
            },
        ];
    }
}
