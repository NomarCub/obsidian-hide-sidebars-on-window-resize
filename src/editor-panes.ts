import type { Workspace, WorkspaceItem, WorkspaceLeaf } from "obsidian";

interface EditorLayout {
    type?: string;
    direction?: string;
    children?: WorkspaceItem[];
}

const HIDDEN_EDITOR_CLASS = "hide-sidebars-resize-hidden-editor";

/** Temporarily hide main-editor splits without detaching their leaves. */
export class ResponsiveEditorPanes {
    private hidden = new Set<HTMLElement>();

    constructor(private workspace: Workspace) {}

    private findSplit(item: WorkspaceItem): WorkspaceItem[] | null {
        const layout = item as WorkspaceItem & EditorLayout;
        if (layout.type === "tabs" || layout.type === "leaf") return null;
        const children = layout.children ?? [];
        // Obsidian's vertical splits arrange editors from left to right.
        if (layout.direction === "vertical" && children.length > 1) return children;
        for (const child of children) {
            const split = this.findSplit(child);
            if (split) return split;
        }
        return null;
    }

    private isWithin(item: WorkspaceItem | null, parent: WorkspaceItem): boolean {
        for (let current = item; current; current = current.parent) {
            if (current === parent) return true;
        }
        return false;
    }

    restore(): boolean {
        const changed = this.hidden.size > 0;
        for (const element of this.hidden) element.classList.remove(HIDDEN_EDITOR_CLASS);
        this.hidden.clear();
        return changed;
    }

    refresh(width: number, enabled: boolean, threshold: number): boolean {
        const children = enabled && width < threshold ? this.findSplit(this.workspace.rootSplit) : null;
        const left = children?.[0];
        if (!children || !left) return this.restore();
        const right = children.slice(1);
        const desired = new Set<HTMLElement>(right.map((item) => item.containerEl));
        let changed = false;
        for (const element of this.hidden) {
            if (desired.has(element)) continue;
            element.classList.remove(HIDDEN_EDITOR_CLASS);
            this.hidden.delete(element);
            changed = true;
        }
        for (const element of desired) {
            if (!this.hidden.has(element)) {
                this.hidden.add(element);
                changed = true;
            }
            element.classList.add(HIDDEN_EDITOR_CLASS);
        }
        if (right.some((item) => this.isWithin(this.workspace.getMostRecentLeaf(), item))) {
            const candidates: WorkspaceLeaf[] = [];
            this.workspace.iterateRootLeaves((leaf) => {
                if (this.isWithin(leaf, left)) candidates.push(leaf);
            });
            const destination =
                candidates.length > 0 ? candidates.sort((a, b) => b.activeTime - a.activeTime)[0] : null;
            if (destination) this.workspace.setActiveLeaf(destination, { focus: false });
        }
        return changed;
    }
}
