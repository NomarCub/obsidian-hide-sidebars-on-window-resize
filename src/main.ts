import { Plugin } from "obsidian";
import type {} from "obsidian-typings";

import { ResponsiveEditorPanes } from "./editor-panes.ts";
import { DEFAULT_SETTINGS, type HideSidebarsOnWindowResizeSettings, SettingsTab } from "./settings.ts";

type ZenModePlugin = Plugin & {
    // see: https://github.com/paperbenni/obsidian-zenmode/blob/1.5.4/main.ts#L433-L445
    settings: { zenMode: boolean };
};

export default class HideSidebarsOnWindowResizePlugin extends Plugin {
    override settings!: HideSidebarsOnWindowResizeSettings;
    previousWidth!: number;
    leftClosedByPlugin = false;
    rightClosedByPlugin = false;
    private editorPanes!: ResponsiveEditorPanes;
    private frame: number | null = null;
    private unloading = false;
    private refreshing = false;

    override async onload(): Promise<void> {
        await this.loadSettings();
        this.editorPanes = new ResponsiveEditorPanes(this.app.workspace);
        this.addSettingTab(new SettingsTab(this.app, this));

        this.app.workspace.onLayoutReady(() => {
            if (this.unloading) return;
            this.previousWidth = window.innerWidth;
            this.refreshSidebars();

            const refresh = (): void => {
                this.scheduleRefresh();
            };
            this.registerEvent(this.app.workspace.on("resize", refresh));
            this.registerEvent(this.app.workspace.on("layout-change", refresh));
            this.registerEvent(this.app.workspace.on("active-leaf-change", refresh));
        });
        this.register(() => {
            this.unloading = true;
            if (this.frame !== null) window.cancelAnimationFrame(this.frame);
            if (this.editorPanes.restore()) this.app.workspace.requestResize();
        });
    }

    private scheduleRefresh(): void {
        if (this.unloading || this.frame !== null) return;
        this.frame = window.requestAnimationFrame(() => {
            this.frame = null;
            this.refreshSidebars();
        });
    }

    refreshSidebars(): void {
        if (this.unloading || this.refreshing) return;
        this.refreshing = true;
        try {
            this.refreshLayout();
        } finally {
            this.refreshing = false;
        }
    }

    private refreshLayout(): void {
        const width = window.innerWidth;

        // Left Sidebar
        if (
            this.settings.manageLeftSidebar &&
            width < this.settings.leftMinWidth &&
            width < this.previousWidth &&
            !this.app.workspace.leftSplit.collapsed
        ) {
            this.app.workspace.leftSplit.collapse();
            this.leftClosedByPlugin = true;
        } else if (
            this.settings.manageLeftSidebar &&
            width > this.settings.leftMinWidth &&
            width > this.previousWidth &&
            this.app.workspace.leftSplit.collapsed &&
            this.settings.showSidebarsBack &&
            !this.isInCompactMode() &&
            (this.settings.reopenManuallyCollapsedSidebars || this.leftClosedByPlugin)
        ) {
            this.app.workspace.leftSplit.expand();
            this.leftClosedByPlugin = false;
        }

        // Right Sidebar
        if (
            this.settings.manageRightSidebar &&
            width < this.settings.rightMinWidth &&
            width < this.previousWidth &&
            !this.app.workspace.rightSplit.collapsed
        ) {
            this.app.workspace.rightSplit.collapse();
            this.rightClosedByPlugin = true;
        } else if (
            this.settings.manageRightSidebar &&
            width > this.settings.rightMinWidth &&
            width > this.previousWidth &&
            this.app.workspace.rightSplit.collapsed &&
            this.settings.showSidebarsBack &&
            !this.isInCompactMode() &&
            (this.settings.reopenManuallyCollapsedSidebars || this.rightClosedByPlugin)
        ) {
            this.app.workspace.rightSplit.expand();
            this.rightClosedByPlugin = false;
        }

        // Clear plugin ownership while the sidebar is open
        if (!this.settings.manageLeftSidebar || !this.app.workspace.leftSplit.collapsed) {
            this.leftClosedByPlugin = false;
        }
        if (!this.settings.manageRightSidebar || !this.app.workspace.rightSplit.collapsed) {
            this.rightClosedByPlugin = false;
        }

        this.previousWidth = width;
        if (
            this.editorPanes.refresh(
                width,
                this.settings.hideRightEditorPanes,
                this.settings.rightEditorHideBelow,
            )
        )
            this.app.workspace.requestResize();
    }

    /** indicates that the app is in a mode where sidebars should not be auto-expanded */
    isInCompactMode(): boolean {
        const zenModePlugin = this.app.plugins.getPlugin("zenmode") as ZenModePlugin | null;
        return zenModePlugin?.settings.zenMode ?? false;
    }

    async loadSettings(): Promise<void> {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
        if (!Number.isFinite(this.settings.rightEditorHideBelow) || this.settings.rightEditorHideBelow <= 0)
            this.settings.rightEditorHideBelow = DEFAULT_SETTINGS.rightEditorHideBelow;
    }
}
