import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { WorkflowApp } from "@/components/WorkflowApp";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("WorkflowApp full 7-upgrade experience", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetAllSettings();
    useWorkflowStore.getState().resetToSample();
  });

  it("walks through macro tags, 7 channels, 4 angle types, collapsible intel, and section actions", () => {
    render(<WorkflowApp />);

    // Point 1 & 2: Macro tags + 7 non-overlapping channels + Chinese summary
    expect(screen.getByText("AI 模型")).toBeInTheDocument();
    expect(screen.getByText("时政")).toBeInTheDocument();
    expect(screen.getByText("股市财经")).toBeInTheDocument();
    expect(screen.getByText("英文区")).toBeInTheDocument();
    expect(screen.getByText("中文区")).toBeInTheDocument();
    expect(screen.getByText("YouTube")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reddit" })).toBeInTheDocument();
    expect(screen.getByText("X-Grok")).toBeInTheDocument();

    // Pick a topic -> Point 3: 4 tailored angle types
    fireEvent.click(
      screen.getByText("Nvidia hits pause on chip shipments to Southeast Asia")
    );
    expect(screen.getByText("推荐 看好")).toBeInTheDocument();
    expect(screen.getByText("对立 质疑")).toBeInTheDocument();
    expect(screen.getByText("测评 对比 教程")).toBeInTheDocument();
    expect(screen.getByText("结合生活 个人影响")).toBeInTheDocument();

    // Skip angle -> Format suggestions with AI tailor, auto-pick, and custom format input
    fireEvent.click(screen.getByText("不写方向 交给 AI"));
    expect(screen.getByText("热点深度长文（高流量主推）")).toBeInTheDocument();
    expect(screen.getByText("AI 结合方向定制形态")).toBeInTheDocument();
    expect(screen.getByText("AI 自动选最佳形态")).toBeInTheDocument();
    expect(screen.getByText("AI 主推")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "或者自定义形态与结构（如：先对比数据再算成本账，做成深度测评长文）..."
      )
    ).toBeInTheDocument();

    // Pick format -> Point 4: Multi-model research & collapsible intel
    fireEvent.click(screen.getByText("热点深度长文（高流量主推）"));
    expect(screen.getByText("多模型全面搜集资料")).toBeInTheDocument();
    expect(screen.getByText("Grok X 扒料")).toBeInTheDocument();

    // Add manual intel -> verify it renders collapsed by default and expands on click
    fireEvent.click(screen.getByText("手动补充"));
    fireEvent.change(
      screen.getByPlaceholderText("出处标题（如 X 正方/反方帖子 原文报道）"),
      { target: { value: "反方供应链风险分析" } }
    );
    fireEvent.change(
      screen.getByPlaceholderText("粘贴你核实过的事实 正反观点或数据..."),
      { target: { value: "东南亚数据中心算力交付将推迟一个季度" } }
    );
    fireEvent.click(screen.getByText("加入情报库"));

    expect(screen.getByText("反方供应链风险分析")).toBeInTheDocument();
    expect(
      screen.queryByText("东南亚数据中心算力交付将推迟一个季度")
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("反方供应链风险分析"));
    expect(
      screen.getByText("东南亚数据中心算力交付将推迟一个季度")
    ).toBeInTheDocument();

    // Go to Step 2 -> verify Chinese title & non-empty sections are auto-filled immediately
    fireEvent.click(screen.getByText("带入资料 开始写稿"));
    const filledState = useWorkflowStore.getState().project;
    expect(/[\u4e00-\u9fa5]/.test(filledState.activeTitle)).toBe(true);
    expect(filledState.sections.every((s) => s.content.trim().length > 0)).toBe(
      true
    );
    expect(screen.getByText("自动填满中文标题与初稿")).toBeInTheDocument();
    expect(screen.getByText("AI 自动配全篇原图")).toBeInTheDocument();
    expect(screen.getAllByText("续写扩充").length).toBeGreaterThan(0);
    expect(screen.getAllByText("加我的观点").length).toBeGreaterThan(0);
    expect(screen.getAllByText("换一版").length).toBeGreaterThan(0);
    expect(screen.getAllByText("配图 / 脱敏").length).toBeGreaterThan(0);
  });

  it("renders Step 3 multi-layout/font 5:2 cover and Step 4 X Articles local asset pack", () => {
    render(<WorkflowApp />);

    // Point 6: Step 3 streamlined 5:2 cover studio (6 typography layouts + collapsible extras)
    fireEvent.click(screen.getByText("视觉"));
    expect(screen.getByText("双色大字+五色药丸")).toBeInTheDocument();
    expect(screen.getByText("纯白极简+描边标签")).toBeInTheDocument();
    expect(screen.getByText("暗夜双栏大字")).toBeInTheDocument();
    expect(screen.getByText("白底双色大留白")).toBeInTheDocument();
    expect(screen.getByText("杂志衬线体")).toBeInTheDocument();
    expect(screen.getByText("重置位置")).toBeInTheDocument();
    expect(screen.getByLabelText("主标题字号")).toBeInTheDocument();
    expect(screen.getByLabelText("副标题字号")).toBeInTheDocument();
    expect(screen.getByLabelText("角标字号")).toBeInTheDocument();
    expect(screen.getByText("隐藏作者名")).toBeInTheDocument();
    expect(screen.getByText("换一版")).toBeInTheDocument();
    expect(screen.getByText("下载 5:2 封面")).toBeInTheDocument();
    expect(
      screen.getByText("进阶：上传底图 / AI 生图 / 品牌 Logo（选填）")
    ).toBeInTheDocument();

    // Point 7: Step 4 X Articles pack + CN/EN AI toggle + pre-flight checks
    fireEvent.click(screen.getByText("导出"));
    expect(
      screen.getByText("发稿前核查（social_publishing）")
    ).toBeInTheDocument();
    expect(
      screen.getByText("中 / 英文一键 AI 切换（全文 + 5:2 封面图及小字同步更新）")
    ).toBeInTheDocument();
    expect(screen.getByText("AI 切换中文版")).toBeInTheDocument();
    expect(screen.getByText("AI 切换英文版")).toBeInTheDocument();
    expect(
      screen.getByText(
        "一键去 X 平台写文章（自动分标题 + H2 小标题 + 5:2 封面）"
      )
    ).toBeInTheDocument();
    expect(screen.getByText("单独复制主标题")).toBeInTheDocument();
    expect(screen.getByText("复制富文本正文（含 H2）")).toBeInTheDocument();
  });
});
