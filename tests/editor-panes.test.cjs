/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS tests load the bundled plugin in a VM. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
/* eslint-enable @typescript-eslint/no-require-imports -- Keep the exception limited to Node test imports. */

const hiddenClass = "hide-sidebars-resize-hidden-editor";

async function fixture(settings = {}, width = 2200) {
    const cleanups = [],
        events = new Map(),
        frames = new Map();
    let frameId = 0;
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
    }
    const branch = (type) => ({
        type,
        children: [],
        parent: null,
        containerEl: {
            style: { display: "flex" },
            classList: {
                values: new Set(),
                add(value) {
                    this.values.add(value);
                },
                remove(value) {
                    this.values.delete(value);
                },
                contains(value) {
                    return this.values.has(value);
                },
            },
        },
    });
    const left = branch("tabs"),
        right = branch("tabs"),
        root = branch("split");
    root.direction = "vertical";
    root.children = [left, right];
    left.parent = root;
    right.parent = root;
    const first = { type: "leaf", parent: left, activeTime: 1 },
        second = { type: "leaf", parent: right, activeTime: 2 };
    left.children = [first];
    right.children = [second];
    const sidebar = () => ({
        collapsed: false,
        collapse() {
            this.collapsed = true;
        },
        expand() {
            this.collapsed = false;
        },
    });
    const workspace = {
        rootSplit: root,
        leftSplit: sidebar(),
        rightSplit: sidebar(),
        activeLeaf: second,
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
        getMostRecentLeaf() {
            return this.activeLeaf;
        },
        iterateRootLeaves(fn) {
            const visit = (item) => {
                if (item.type === "leaf") fn(item);
                else item.children.forEach(visit);
            };
            visit(root);
        },
        setActiveLeaf(leaf) {
            this.activeLeaf = leaf;
            events.get("active-leaf-change")?.();
        },
    };
    const win = {
        innerWidth: width,
        requestAnimationFrame(fn) {
            const id = ++frameId;
            frames.set(id, fn);
            return id;
        },
        cancelAnimationFrame(id) {
            frames.delete(id);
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
    const flush = () => {
        let count = 0;
        while (frames.size) {
            if (++count > 20) throw Error("Resize loop");
            const [id, fn] = frames.entries().next().value;
            frames.delete(id);
            fn();
        }
    };
    return {
        plugin,
        workspace,
        root,
        left,
        right,
        first,
        second,
        events,
        frames,
        branch,
        flush,
        hidden: () => right.containerEl.classList.contains(hiddenClass),
        resize(value) {
            win.innerWidth = value;
            plugin.refreshSidebars();
            flush();
        },
        unload() {
            for (const fn of cleanups.reverse()) fn();
            flush();
        },
    };
}

test("hides the right main editor only when enabled, preserving its tabs and sidebar", async () => {
    const f = await fixture({ manageLeftSidebar: false, manageRightSidebar: false });
    f.resize(1600);
    assert.equal(f.hidden(), false);
    f.plugin.settings.hideRightEditorPanes = true;
    f.resize(1600);
    assert.equal(f.hidden(), true);
    assert.equal(f.right.children[0], f.second);
    assert.equal(f.workspace.activeLeaf, f.first);
    assert.equal(f.workspace.rightSplit.collapsed, false);
    assert.equal(f.left.containerEl.classList.contains(hiddenClass), false);
    f.resize(1700);
    assert.equal(f.hidden(), false);
    assert.equal(f.workspace.activeLeaf, f.first, "restoration does not steal focus");
});

test("disabling and unloading restore visibility and cancel pending resize work", async () => {
    const f = await fixture({ hideRightEditorPanes: true }, 1600);
    assert.equal(f.hidden(), true);
    Object.assign(f.right.containerEl.style, { display: "block" });
    f.plugin.settings.hideRightEditorPanes = false;
    f.resize(1600);
    assert.equal(f.hidden(), false);
    assert.equal(f.right.containerEl.style.display, "block");
    f.plugin.settings.hideRightEditorPanes = true;
    f.resize(1600);
    f.events.get("layout-change")();
    assert.equal(f.frames.size, 1);
    f.unload();
    assert.equal(f.hidden(), false);
    assert.equal(f.frames.size, 0);
    assert.equal(f.events.size, 0);
});

test("stacked panes are retained and nested side-by-side splits are supported", async () => {
    const f = await fixture({ hideRightEditorPanes: true });
    f.root.direction = "horizontal";
    f.resize(1600);
    assert.equal(f.hidden(), false);
    const nested = f.branch("split");
    nested.direction = "vertical";
    nested.children = [f.left, f.right];
    nested.parent = f.root;
    f.root.children = [nested];
    f.left.parent = nested;
    f.right.parent = nested;
    f.resize(1600);
    assert.equal(f.hidden(), true);
    f.root.children = [f.left];
    f.left.parent = f.root;
    f.resize(1600);
    assert.equal(f.hidden(), false, "release a removed split");
});

test("single-editor layouts and invalid thresholds are safe", async () => {
    const f = await fixture({ hideRightEditorPanes: true, rightEditorHideBelow: -1 });
    assert.equal(f.plugin.settings.rightEditorHideBelow, 1700);
    f.root.children = [f.left];
    f.resize(1600);
    assert.equal(f.hidden(), false);
    f.unload();
});
