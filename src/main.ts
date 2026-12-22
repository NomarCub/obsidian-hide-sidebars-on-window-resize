import { Plugin } from "obsidian";
import type {} from "obsidian-typings";

import { DEFAULT_SETTINGS, type HideSidebarsOnWindowResizeSettings, SettingsTab } from "./settings.ts";

type ZenModePlugin = Plugin & {
    // see: https://github.com/paperbenni/obsidian-zenmode/blob/1.5.4/main.ts#L433-L445
    settings: { zenMode: boolean };
};

// setSize and size are desktop sidedock internals, so check them before use.
interface ResizableSidebar {
    collapsed: boolean;
    size: number;
    setSize(size: number): void;
}

export default class HideSidebarsOnWindowResizePlugin extends Plugin {
    override settings!: HideSidebarsOnWindowResizeSettings;
    previousWidth!: number;
    leftClosedByPlugin = false;
    rightClosedByPlugin = false;
    private unloading = false;

    override async onload(): Promise<void> {
        await this.loadSettings();
        this.addSettingTab(new SettingsTab(this.app, this));

        this.app.workspace.onLayoutReady(() => {
            if (this.unloading) return;
            this.previousWidth = window.innerWidth;
            this.refreshSidebars();

            this.registerEvent(
                this.app.workspace.on("resize", () => {
                    this.refreshSidebars();
                }),
            );
        });
        this.register(() => {
            this.unloading = true;
            if (this.restoreLeftSidebarWidth()) this.app.workspace.requestResize();
        });
    }

    refreshSidebars(): void {
        if (this.unloading) return;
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
        if (this.refreshLeftSidebarWidth(width)) this.app.workspace.requestResize();
    }

    private getResizableLeftSidebar(): ResizableSidebar | null {
        const split = this.app.workspace.leftSplit as unknown as ResizableSidebar;
        return typeof split.setSize === "function" && Number.isFinite(split.size) && split.size > 0
            ? split
            : null;
    }

    private saveSidebarWidth(): void {
        void this.saveData(this.settings).catch((error: unknown) => {
            console.error("Hide Sidebars on Window Resize: failed to save sidebar width", error);
        });
    }

    private refreshLeftSidebarWidth(width: number): boolean {
        if (!this.settings.resizeLeftSidebar || width >= this.settings.leftResizeBelow) {
            return this.restoreLeftSidebarWidth();
        }
        const split = this.getResizableLeftSidebar();
        if (
            !split ||
            !Number.isFinite(this.settings.narrowLeftSidebarWidth) ||
            this.settings.narrowLeftSidebarWidth <= 0
        )
            return false;
        if (this.settings.leftWidthBeforeOverride === null) {
            this.settings.leftWidthBeforeOverride = split.size;
            this.saveSidebarWidth();
        }
        if (split.collapsed || Math.abs(split.size - this.settings.narrowLeftSidebarWidth) < 0.5)
            return false;
        split.setSize(this.settings.narrowLeftSidebarWidth);
        return true;
    }

    private restoreLeftSidebarWidth(): boolean {
        const original = this.settings.leftWidthBeforeOverride;
        const split = this.getResizableLeftSidebar();
        if (!split || original === null) return false;
        split.setSize(original);
        this.settings.leftWidthBeforeOverride = null;
        this.saveSidebarWidth();
        return true;
    }

    /** indicates that the app is in a mode where sidebars should not be auto-expanded */
    isInCompactMode(): boolean {
        const zenModePlugin = this.app.plugins.getPlugin("zenmode") as ZenModePlugin | null;
        return zenModePlugin?.settings.zenMode ?? false;
    }

    async loadSettings(): Promise<void> {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
        for (const key of ["leftResizeBelow", "narrowLeftSidebarWidth"] as const) {
            if (!Number.isFinite(this.settings[key]) || this.settings[key] <= 0)
                this.settings[key] = DEFAULT_SETTINGS[key];
        }
        const previous = this.settings.leftWidthBeforeOverride;
        if (previous !== null && (!Number.isFinite(previous) || previous <= 0))
            this.settings.leftWidthBeforeOverride = null;
    }
}
