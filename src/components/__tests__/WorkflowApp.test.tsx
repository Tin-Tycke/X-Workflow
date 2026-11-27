import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { WorkflowApp } from "@/components/WorkflowApp";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("WorkflowApp progressive funnel and navigation", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetAllSettings();
    useWorkflowStore.getState().resetToSample();
  });

  it("walks through hotspot search -> angle -> format -> intel collection -> draft", () => {
    render(<WorkflowApp />);

    // Stage 1A: Hotspot search landing
    expect(screen.getByText("今天想抓什么热点？")).toBeInTheDocument();

    // Pick first hot topic -> Stage 1B: Angle
    fireEvent.click(
      screen.getByText("AI Agent 自动化工作流从玩具走向日常生产")
    );
    expect(screen.getByText("你想从什么方向切入？")).toBeInTheDocument();

    // Pick angle -> Stage 1C: Format
    fireEvent.click(screen.getByText("实操提效 / 上手体验"));
    expect(screen.getByText("打算做成什么内容形态？")).toBeInTheDocument();

    // Pick format -> Stage 1D: Locked topic & wide-range intel collection
    fireEvent.click(screen.getByText("工具测评（红框实操）"));
    expect(screen.getByText("大范围收集消息")).toBeInTheDocument();
    expect(screen.getByText("一键大范围收集消息")).toBeInTheDocument();

    // Add manual intel & handoff to Step 2 Draft
    fireEvent.click(screen.getByText("手动补充"));
    fireEvent.change(
      screen.getByPlaceholderText("情报标题（如：Grok 搜集要点 / 某大 V 观点）"),
      { target: { value: "社区实测反馈" } }
    );
    fireEvent.change(
      screen.getByPlaceholderText("粘贴你从 Grok / Gemini / X / 文章里收集到的消息要点..."),
      { target: { value: "本地工作流平均节省 60% 排版时间" } }
    );
    fireEvent.click(screen.getByText("加入情报库"));
    expect(screen.getByText("社区实测反馈")).toBeInTheDocument();

    fireEvent.click(screen.getByText("带入情报，开始写稿"));
    expect(screen.getByText("主标题")).toBeInTheDocument();
    expect(
      screen.getByText(/已带入的情报与参考素材/)
    ).toBeInTheDocument();
  });

  it("navigates across steps and opens settings modal", () => {
    render(<WorkflowApp />);

    fireEvent.click(screen.getByText("视觉"));
    expect(screen.getByText("5:2 主题封面（1500 × 600）")).toBeInTheDocument();

    fireEvent.click(screen.getByText("导出"));
    expect(screen.getByText("导出 .docx")).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Google · 网页版/));
    expect(
      screen.getByRole("dialog", { name: "工作流与 API 设置" })
    ).toBeInTheDocument();
  });
});
