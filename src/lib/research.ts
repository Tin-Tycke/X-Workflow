import type { AngleOption, ContentMode, HotTopic, IntelItem } from "@/types/workflow";

export const QUICK_HOTSPOT_TAGS = [
  "AI Agent",
  "Claude / Cursor",
  "开源工具",
  "大模型发布",
  "独立开发",
];

export function buildAngleOptions(topicTitle: string): AngleOption[] {
  const clean = topicTitle.trim() || "该热点";
  return [
    {
      id: "angle-practical",
      title: "实操提效 / 上手体验",
      description: `从真实使用流程切入，拆解「${clean}」如何帮普通人省时间、具体怎么用。`,
    },
    {
      id: "angle-contrarian",
      title: "反常识 / 避坑拆解",
      description: `跳出跟风吹捧，指出「${clean}」被忽略的坑、局限或底层真相。`,
    },
    {
      id: "angle-compare",
      title: "横向对比 / 选型指南",
      description: `把「${clean}」与同类主流方案做维度对比，给出明确适用人群建议。`,
    },
    {
      id: "angle-trend",
      title: "行业信号 / 趋势判断",
      description: `从「${clean}」背后的产业变化切入，输出有前瞻性的个人判断。`,
    },
  ];
}

export function getDefaultHotTopics(query = ""): HotTopic[] {
  const q = query.trim().toLowerCase();
  const curated: HotTopic[] = [
    {
      id: "hot-agent-workflow",
      title: "AI Agent 自动化工作流从玩具走向日常生产",
      summary: "越来越多创作者和开发者用本地 Agent + Skill 串起信息搜集、写作与交付闭环。",
      tag: "AI Agent",
      source: "趋势精选",
      heat: "高热",
    },
    {
      id: "hot-coding-ide",
      title: "AI 编程工具新世代：Cursor / Claude Code / Antigravity 实测对比",
      summary: "多文件重构、自动跑测试与后台 Subagent 协作正在改变个人开发者的产出上限。",
      tag: "Claude / Cursor",
      source: "趋势精选",
      heat: "热门",
    },
    {
      id: "hot-opensource-cli",
      title: "开源终端工具与本地优先（Local-First）效率软件回潮",
      summary: "零订阅费、数据完全留在本地的轻量化工具在 X 科技圈持续获得高收藏与转发。",
      tag: "开源工具",
      source: "趋势精选",
      heat: "上升",
    },
    {
      id: "hot-model-release",
      title: "新一代多模态大模型发布：速度、长上下文与成本拐点",
      summary: "推理成本大幅下降后，过去跑不起的批量信息搜集与长文分析工作流变得触手可及。",
      tag: "大模型发布",
      source: "趋势精选",
      heat: "高热",
    },
    {
      id: "hot-indie-content",
      title: "一人公司如何用内容工作流把 X 账号做成稳定获客渠道",
      summary: "从热点发现、观点细分到图文长贴标准化生产，单人日更不再依赖灵感爆发。",
      tag: "独立开发",
      source: "趋势精选",
      heat: "常青",
    },
  ];

  if (!q) return curated;
  const matched = curated.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q)
  );
  if (matched.length > 0) return matched;
  return [
    {
      id: `hot-custom-${Date.now()}`,
      title: `深度聚焦：${query.trim()} 最新动态与实操价值`,
      summary: `围绕「${query.trim()}」展开的热点切入主题，可在下一步继续细分方向并全网搜集素材。`,
      tag: "自定义热点",
      source: "关键词生成",
      heat: "自定义",
    },
    ...curated.slice(0, 3),
  ];
}

export function buildIntelPrompt(params: {
  topic: string;
  angle: string;
  mode: ContentMode;
  providerName: string;
}): string {
  return [
    `请帮我围绕以下 X 长文选题，进行大范围情报与素材搜集（适配 ${params.providerName}）：`,
    `- 最终主题：${params.topic}`,
    `- 切入方向：${params.angle}`,
    `- 内容形态：${params.mode}`,
    "",
    "请按以下结构输出高密度素材（附带关键数据、案例或争议点）：",
    "1. 核心事实与最新进展（3-5 条）",
    "2. 社区/用户真实反馈与高频痛点（3 条）",
    "3. 可用于文章论证的数据、对比案例或金句（3 条）",
    "4. 建议重点核实或配图演示的 2-3 个细节",
  ].join("\n");
}

export function compileIntelToReference(items: IntelItem[]): string {
  const selected = items.filter((item) => item.selected);
  if (selected.length === 0) return "";
  return selected
    .map(
      (item, idx) =>
        `[${idx + 1}] (${item.source}) ${item.title}\n${item.snippet}${
          item.url ? `\n来源：${item.url}` : ""
        }`
    )
    .join("\n\n");
}
