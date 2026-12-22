/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS tests load the bundled plugin in a VM. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
/* eslint-enable @typescript-eslint/no-require-imports -- Keep the exception limited to Node test imports. */

async function fixture(settings = {}, width = 2200) {
    const cleanups = [];
    const writes = [];
    const events = new Map();
    class Plugin {
        register(fn) {
            cleanups.push(fn);
        }
        registerEvent(off) {
            this.register(off);
        }
        addSettingTab() {}
        async loadData() {
            return settings;
        }
        async saveData(data) {
            writes.push(structuredClone(data));
        }
    }
    const win = { innerWidth: width };
    const sidebar = () => ({
        size: 548,
        collapsed: false,
        setSize(value) {
            this.size = value;
        },
        collapse() {
            this.collapsed = true;
        },
        expand() {
            this.collapsed = false;
        },
    });
    const workspace = {
        leftSplit: sidebar(),
        rightSplit: sidebar(),
        onLayoutReady(fn) {
            fn();
        },
        on(name, fn) {
            events.set(name, fn);
            return () => events.delete(name);
        },
        requestResize() {
            events.get("resize")?.();
        },
    };
    const context = {
        module: { exports: {} },
        console,
        window: win,
        require: () => ({ Plugin, PluginSettingTab: class {} }),
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../main.js"), "utf8"), context);
    const PluginClass = context.module.exports.default ?? context.module.exports;
    const plugin = new PluginClass();
    plugin.app = { workspace, plugins: { getPlugin: () => null } };
    await plugin.onload();
    return {
        plugin,
        workspace,
        events,
        writes,
        resize(value) {
            win.innerWidth = value;
            plugin.refreshSidebars();
        },
        unload() {
            for (const fn of cleanups.reverse()) fn();
        },
    };
}

test("width control is opt-in and restores the original width at its breakpoint", async () => {
    const f = await fixture();
    f.resize(1800);
    assert.equal(f.workspace.leftSplit.size, 548);
    f.plugin.settings.resizeLeftSidebar = true;
    f.resize(1800);
    assert.equal(f.workspace.leftSplit.size, 400);
    assert.equal(f.writes.at(-1).leftWidthBeforeOverride, 548);
    const count = f.writes.length;
    f.resize(1799);
    f.resize(1800);
    assert.equal(f.writes.length, count);
    f.resize(2000);
    assert.equal(f.workspace.leftSplit.size, 548);
    assert.equal(f.plugin.settings.leftWidthBeforeOverride, null);
});

test("sidebar hiding remains independent and collapsed sidebars stay collapsed", async () => {
    const f = await fixture({ resizeLeftSidebar: true });
    f.resize(1800);
    f.resize(1000);
    assert.equal(f.workspace.leftSplit.collapsed, true);
    f.resize(1600);
    assert.equal(f.workspace.leftSplit.collapsed, false);
    assert.equal(f.workspace.leftSplit.size, 400);
    f.workspace.leftSplit.collapse();
    f.resize(2200);
    assert.equal(f.workspace.leftSplit.collapsed, true);
    assert.equal(f.workspace.leftSplit.size, 548);
});

test("disabling or unloading restores width and unregisters resize handlers", async () => {
    const f = await fixture({ resizeLeftSidebar: true }, 1800);
    f.plugin.settings.resizeLeftSidebar = false;
    f.resize(1800);
    assert.equal(f.workspace.leftSplit.size, 548);
    f.plugin.settings.resizeLeftSidebar = true;
    f.resize(1800);
    f.unload();
    assert.equal(f.workspace.leftSplit.size, 548);
    assert.equal(f.events.size, 0);
});

test("saved original width is recovered after restart and invalid settings are rejected", async () => {
    const f = await fixture({ resizeLeftSidebar: true, leftWidthBeforeOverride: 620 });
    assert.equal(f.workspace.leftSplit.size, 620);
    const invalid = await fixture(
        {
            resizeLeftSidebar: true,
            narrowLeftSidebarWidth: -10,
            leftResizeBelow: 0,
            leftWidthBeforeOverride: -1,
        },
        1800,
    );
    assert.equal(invalid.workspace.leftSplit.size, 400);
    invalid.resize(2200);
    assert.equal(invalid.workspace.leftSplit.size, 548);
});
