import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { WorkflowApp } from "@/components/WorkflowApp";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("WorkflowApp curated sources funnel and voice-enforced AI writer", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetAllSettings();
    useWorkflowStore.getState().resetToSample();
  });

  it("supports category filtering, skipping angle, and voice-sanitized AI paste-fill", () => {
    render(<WorkflowApp />);

    expect(screen.getByText("今天想抓什么热点？")).toBeInTheDocument();
    expect(screen.getByText("快讯媒体")).toBeInTheDocument();
    expect(screen.getByText("实验室官方")).toBeInTheDocument();
    expect(screen.getByText("中文区")).toBeInTheDocument();

    // Pick a topic -> Stage 1B: Angle
    fireEvent.click(
      screen.getByText(
        "OpenAI 与 Anthropic 争夺桌面 Agent 入口 谁先把浏览器和本地文件接顺"
      )
    );
    expect(screen.getByText("你想从什么方向切入？（可选）")).toBeInTheDocument();

    // Skip writing angle -> Stage 1C: Format
    fireEvent.click(screen.getByText("不写方向，交给 AI 决定"));
    expect(screen.getByText("打算做成什么内容形态？")).toBeInTheDocument();

    // Pick format -> Stage 1D: Research
    fireEvent.click(screen.getByText("行业新闻长贴"));
    expect(screen.getByText("大范围收集消息")).toBeInTheDocument();
    expect(screen.getByText("Grok X 扒料")).toBeInTheDocument();

    // Go to Step 2 AI writer
    fireEvent.click(screen.getByText("进入 AI 写稿台"));
    expect(
      screen.getByText("AI 全自动写稿台（已加载你的口吻铁律）")
    ).toBeInTheDocument();

    // Paste AI response with forbidden middle dot & opener -> automatically sanitized
    fireEvent.click(screen.getByText("粘贴回填"));
    fireEvent.change(
      screen.getByPlaceholderText("粘贴 AI 生成的 JSON 或 Markdown 全文..."),
      {
        target: {
          value: JSON.stringify({
            titleCandidates: ["先说人话：桌面 Agent · 入口变天"],
            activeTitle: "先说人话：桌面 Agent · 入口变天",
            intro: "不用等明年 今年浏览器和本地文件入口就会被接管",
            sections: [
              {
                heading: "",
                content: "我实测下来 真正卡脖子的不是模型智商而是权限打通",
              },
            ],
            cta: "壳产品活不过这一轮",
            firstReplyLinks: ["https://openai.com/news/"],
          }),
        },
      }
    );
    fireEvent.click(screen.getByText("解析并填充全文"));

    expect(useWorkflowStore.getState().project.activeTitle).toBe(
      "桌面 Agent 入口变天"
    );
    expect(useWorkflowStore.getState().project.firstReplyLinks).toContain(
      "https://openai.com/news/"
    );
  });

  it("navigates across steps, opens live page checks, and shows Muse + pre-flight checks", () => {
    render(<WorkflowApp />);

    // Open Live Page Checks modal
    fireEvent.click(screen.getByText("页面巡检"));
    expect(
      screen.getByRole("dialog", { name: "页面巡检 live_page_checks" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("关闭页面巡检"));

    // Step 3: Visual + Muse useapi.net
    fireEvent.click(screen.getByText("视觉"));
    expect(screen.getByText("5:2 主题封面（1500 × 600）")).toBeInTheDocument();
    expect(
      screen.getByText("Muse 出图出视频（muse-video / useapi.net）")
    ).toBeInTheDocument();

    // Step 4: social_publishing pre-flight checks + export
    fireEvent.click(screen.getByText("导出"));
    expect(
      screen.getByText("发稿前核查（social_publishing）")
    ).toBeInTheDocument();
    expect(screen.getByText("导出 .docx")).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Google 网页版/));
    expect(
      screen.getByRole("dialog", { name: "工作流与 API 设置" })
    ).toBeInTheDocument();
  });
});
