import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { WorkflowApp } from "@/components/WorkflowApp";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("WorkflowApp progressive funnel and AI writer", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetAllSettings();
    useWorkflowStore.getState().resetToSample();
  });

  it("supports skipping angle, collecting intel, and auto-filling AI-generated draft", () => {
    render(<WorkflowApp />);

    // Stage 1A: Hotspot search landing
    expect(screen.getByText("今天想抓什么热点？")).toBeInTheDocument();

    // Pick a broad hot topic -> Stage 1B: Angle
    fireEvent.click(
      screen.getByText("AI Agent 走进日常办公：普通人也能搭自己的自动化助手")
    );
    expect(screen.getByText("你想从什么方向切入？（可选）")).toBeInTheDocument();

    // Skip writing angle -> let AI decide -> Stage 1C: Format
    fireEvent.click(screen.getByText("不写方向，交给 AI 决定"));
    expect(screen.getByText("打算做成什么内容形态？")).toBeInTheDocument();

    // Pick format -> Stage 1D: Research
    fireEvent.click(screen.getByText("行业新闻长贴"));
    expect(screen.getByText("大范围收集消息")).toBeInTheDocument();

    // Go to Step 2 AI writer
    fireEvent.click(screen.getByText("进入 AI 写稿台"));
    expect(screen.getByText("AI 全自动写稿台")).toBeInTheDocument();

    // Paste AI response and auto-fill full draft
    fireEvent.click(screen.getByText("粘贴回填"));
    fireEvent.change(
      screen.getByPlaceholderText("粘贴 AI 生成的 JSON 或 Markdown 全文..."),
      {
        target: {
          value: JSON.stringify({
            titleCandidates: ["AI 自动生成标题 1", "AI 自动生成标题 2"],
            activeTitle: "AI 自动生成标题 1",
            intro: "这是 AI 生成的开头引言。",
            sections: [
              { heading: "一、为什么现在爆发", content: "AI 生成的核心段落。" },
            ],
            cta: "你怎么看？评论区聊聊。",
          }),
        },
      }
    );
    fireEvent.click(screen.getByText("解析并填充全文"));

    expect(useWorkflowStore.getState().project.activeTitle).toBe(
      "AI 自动生成标题 1"
    );
    expect(useWorkflowStore.getState().project.sections[0].heading).toBe(
      "一、为什么现在爆发"
    );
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
