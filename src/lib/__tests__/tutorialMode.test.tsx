import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StepTopic } from "@/components/steps/StepTopic";
import { normalizedBoxesToPixels } from "@/lib/screenshotAnnotator";
import { computeHorizontalStitchPlan } from "@/lib/tutorialStitch";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("Tutorial Mode (Agent / Freebie hands-on workflow)", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkflowStore.getState().resetToSample();
  });

  it("computes horizontal 5:2-like multi-step stitch plans with arrows between steps", () => {
    const plan = computeHorizontalStitchPlan([
      { label: "点右上角升级", stepNumber: 1 },
      { label: "填学校邮箱", stepNumber: 2 },
      { label: "绑定虚拟卡", stepNumber: 3 },
    ]);

    expect(plan.width).toBe(2100);
    expect(plan.height).toBe(820);
    expect(plan.slots).toHaveLength(3);
    expect(plan.slots[0].arrowAfterX).toBeDefined();
    expect(plan.slots[1].arrowAfterX).toBeDefined();
    expect(plan.slots[2].arrowAfterX).toBeUndefined();
    expect(plan.slots[1].cardX).toBeGreaterThan(plan.slots[0].cardX);
  });

  it("converts normalized 0..1000 AI boxes into pixel redact and redbox annotations", () => {
    const boxes = normalizedBoxesToPixels(
      [{ ymin: 100, xmin: 200, ymax: 150, xmax: 500, label: "邮箱" }],
      [{ ymin: 400, xmin: 700, ymax: 480, xmax: 900, label: "升级按钮" }],
      1000,
      500
    );

    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toMatchObject({
      tool: "redact",
      x: 200,
      y: 50,
      w: 300,
      h: 25,
    });
    expect(boxes[1]).toMatchObject({
      tool: "redbox",
      x: 700,
      y: 200,
      w: 200,
      h: 40,
    });
  });

  it("manages tutorial steps, reordering, merging into a horizontal strip, and applying draft", () => {
    const store = useWorkflowStore.getState();
    store.setTrack("tutorial");
    store.updateTutorialMeta({
      topicKeyword: "Google 学生优惠 30 块用上 Claude",
      tutorialNotes: "美区节点亲测通过",
      tutorialSourceLinks: "https://one.google.com\nhttps://claude.ai",
    });

    store.addTutorialSteps([
      { id: "t1", rawDataUrl: "data:image/png;base64,AAA", note: "步骤一", boxes: [] },
      { id: "t2", rawDataUrl: "data:image/png;base64,BBB", note: "步骤二", boxes: [] },
      { id: "t3", rawDataUrl: "data:image/png;base64,CCC", note: "步骤三", boxes: [] },
    ]);

    useWorkflowStore.getState().moveTutorialStep("t2", "up");
    expect(
      useWorkflowStore.getState().project.tutorialSteps?.map((s) => s.id)
    ).toEqual(["t2", "t1", "t3"]);

    // Merge t2 + t1 into a single horizontal strip
    useWorkflowStore.getState().replaceTutorialStepsWithMerged(["t2", "t1"], {
      id: "merged-1",
      rawDataUrl: "data:image/png;base64,MERGED",
      annotatedDataUrl: "data:image/png;base64,MERGED",
      note: "1. 步骤二 → 2. 步骤一",
      boxes: [],
      isMergedStrip: true,
    });

    expect(
      useWorkflowStore.getState().project.tutorialSteps?.map((s) => s.id)
    ).toEqual(["merged-1", "t3"]);
  });

  it("switches cleanly between 热点资讯流 and 实操教程流 in StepTopic", () => {
    render(<StepTopic onOpenSettings={vi.fn()} />);

    expect(screen.getByText("热点资讯流")).toBeInTheDocument();
    expect(screen.getByText("实操教程流（Agent / 白嫖）")).toBeInTheDocument();

    fireEvent.click(screen.getByText("实操教程流（Agent / 白嫖）"));
    expect(screen.getByText("教程 / 白嫖攻略主题")).toBeInTheDocument();
    expect(screen.getByText("AI 全部脱敏 & 标红框")).toBeInTheDocument();
    expect(screen.getByText(/横向拼成流程长图/)).toBeInTheDocument();
    expect(screen.getByText("复制给 Muse 网页版做图/协同")).toBeInTheDocument();
  });
});
