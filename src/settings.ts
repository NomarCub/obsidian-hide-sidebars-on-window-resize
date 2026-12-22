import { type App, PluginSettingTab, type SettingDefinitionItem } from "obsidian";

import type HideSidebarsOnWindowResizePlugin from "./main.ts";

export interface HideSidebarsOnWindowResizeSettings {
    manageLeftSidebar: boolean;
    manageRightSidebar: boolean;
    leftMinWidth: number;
    rightMinWidth: number;
    showSidebarsBack: boolean;
    reopenManuallyCollapsedSidebars: boolean;
    resizeLeftSidebar: boolean;
    leftResizeBelow: number;
    narrowLeftSidebarWidth: number;
    leftWidthBeforeOverride: number | null;
}

export const DEFAULT_SETTINGS: HideSidebarsOnWindowResizeSettings = {
    manageLeftSidebar: true,
    manageRightSidebar: true,
    leftMinWidth: 1_400,
    rightMinWidth: 1_100,
    showSidebarsBack: true,
    reopenManuallyCollapsedSidebars: false,
    resizeLeftSidebar: false,
    leftResizeBelow: 2_000,
    narrowLeftSidebarWidth: 400,
    leftWidthBeforeOverride: null,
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
                heading: "Left sidebar width",
                items: [
                    {
                        name: "Use a custom left sidebar width in narrow windows",
                        desc: "Restore the previous sidebar width when the window widens. This does not reopen a collapsed sidebar.",
                        control: {
                            type: "toggle",
                            key: "resizeLeftSidebar",
                            defaultValue: DEFAULT_SETTINGS.resizeLeftSidebar,
                        },
                    },
                    {
                        name: "Use custom width below window width",
                        desc: "Window width in pixels. Set this above the sidebar-hiding threshold for an intermediate, narrower sidebar.",
                        control: {
                            type: "number",
                            key: "leftResizeBelow",
                            defaultValue: DEFAULT_SETTINGS.leftResizeBelow,
                            validate: (value) =>
                                Number.isFinite(value) && value > 0
                                    ? undefined
                                    : "Enter a positive width in pixels",
                        },
                    },
                    {
                        name: "Left sidebar width in narrow windows",
                        desc: "Sidebar width in pixels. Useful for two-pane navigators such as Notebook Navigator.",
                        control: {
                            type: "number",
                            key: "narrowLeftSidebarWidth",
                            defaultValue: DEFAULT_SETTINGS.narrowLeftSidebarWidth,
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
