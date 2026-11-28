import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DraftsModal } from "@/components/DraftsModal";
import { computeCanvasSnap } from "@/lib/coverSnap";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("P1 workflow upgrades", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkflowStore.setState({ drafts: [], undoStack: [] });
    useWorkflowStore.getState().resetToSample();
  });

  it("supports multi-draft saving, switching, duplicating, and deleting", () => {
    const store = useWorkflowStore.getState();
    store.setActiveTitle("第一篇热点长文");
    store.saveCurrentToDrafts();

    const firstId = useWorkflowStore.getState().project.id;
    expect(useWorkflowStore.getState().drafts.length).toBe(1);

    // Create a second blank draft (auto-saves the first)
    useWorkflowStore.getState().createNewDraft("tool-review");
    useWorkflowStore.getState().setActiveTitle("第二篇工具测评");
    const secondId = useWorkflowStore.getState().project.id;
    expect(secondId).not.toBe(firstId);

    // Switch back to the first draft
    useWorkflowStore.getState().switchDraft(firstId);
    expect(useWorkflowStore.getState().project.activeTitle).toBe(
      "第一篇热点长文"
    );

    // Duplicate the first draft
    useWorkflowStore.getState().duplicateDraft(firstId);
    const copies = useWorkflowStore
      .getState()
      .drafts.filter((d) => d.activeTitle.includes("（副本）"));
    expect(copies.length).toBe(1);

    // Delete the duplicate
    useWorkflowStore.getState().deleteDraft(copies[0].id);
    expect(
      useWorkflowStore
        .getState()
        .drafts.some((d) => d.id === copies[0].id)
    ).toBe(false);
  });

  it("moves sections up and down cleanly within bounds", () => {
    const store = useWorkflowStore.getState();
    const initial = store.project.sections.map((s) => s.id);
    expect(initial.length).toBeGreaterThanOrEqual(2);

    // Moving first section up is a no-op
    store.moveSection(initial[0], "up");
    expect(useWorkflowStore.getState().project.sections.map((s) => s.id)).toEqual(
      initial
    );

    // Moving first section down swaps index 0 and 1
    store.moveSection(initial[0], "down");
    const swapped = useWorkflowStore.getState().project.sections.map((s) => s.id);
    expect(swapped[0]).toBe(initial[1]);
    expect(swapped[1]).toBe(initial[0]);

    // Moving it back up restores original order
    useWorkflowStore.getState().moveSection(initial[0], "up");
    expect(useWorkflowStore.getState().project.sections.map((s) => s.id)).toEqual(
      initial
    );
  });

  it("records undo snapshots before AI/script overwrites and restores previous version", () => {
    const store = useWorkflowStore.getState();
    store.setActiveTitle("原版简体标题");
    store.setIntro("原版简体开头");

    store.convertProjectScript("zh-TW");
    expect(useWorkflowStore.getState().undoStack.length).toBe(1);
    expect(useWorkflowStore.getState().project.activeTitle).not.toBe(
      "原版简体标题"
    );

    useWorkflowStore.getState().undoLastChange();
    expect(useWorkflowStore.getState().project.activeTitle).toBe("原版简体标题");
    expect(useWorkflowStore.getState().project.intro).toBe("原版简体开头");
    expect(useWorkflowStore.getState().undoStack.length).toBe(0);
  });

  it("snaps cover elements to canvas centerlines and safe margins", () => {
    // Logo near center (750 - 100 = 650, 300 - 100 = 200)
    const logoCenter = computeCanvasSnap({
      x: 656,
      y: 194,
      anchor: "logo",
      boxSize: 200,
    });
    expect(logoCenter).toEqual({ x: 650, y: 200, guideX: 750, guideY: 300 });

    // Center-aligned title near center X
    const centerTitle = computeCanvasSnap({
      x: 742,
      y: 250,
      anchor: "center",
    });
    expect(centerTitle).toEqual({ x: 750, y: 250, guideX: 750, guideY: null });

    // Left-aligned text near safe left margin (120)
    const leftText = computeCanvasSnap({
      x: 126,
      y: 305,
      anchor: "left",
    });
    expect(leftText).toEqual({ x: 120, y: 300, guideX: 120, guideY: 300 });
  });

  it("renders DraftsModal and allows creating a new blank draft", () => {
    useWorkflowStore.getState().setActiveTitle("当前正在写的稿子");
    const onClose = vi.fn();

    render(<DraftsModal open={true} onClose={onClose} />);
    expect(screen.getByText("当前正在写的稿子")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /新建空白草稿/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(useWorkflowStore.getState().project.activeTitle).toBe("");
    expect(useWorkflowStore.getState().drafts.length).toBeGreaterThanOrEqual(2);
  });
});
