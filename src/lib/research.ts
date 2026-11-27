import type {
  AngleOption,
  ArticleProject,
  AuthorProfile,
  ContentMode,
  HotTopic,
  IntelItem,
} from "@/types/workflow";
import { getContentModeMeta } from "@/lib/templates";

export interface GeneratedDraftPayload {
  titleCandidates: string[];
  activeTitle: string;
  intro: string;
  sections: Array<{
    heading: string;
    content: string;
    imageCaption?: string;
  }>;
  cta: string;
  coverTitle?: string;
  coverSubtitle?: string;
}

export const QUICK_HOTSPOT_TAGS = [
  "AI 科技",
  "商业财经",
  "效率工具",
  "消费趋势",
  "全球热点",
  "独立开发",
];

export function parseRssItems(
  xml: string,
  limit = 6
): Array<{ title: string; link: string; pubDate?: string; source?: string }> {
  const items: Array<{
    title: string;
    link: string;
    pubDate?: string;
    source?: string;
  }> = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  const decode = (str: string) =>
    str
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<[^>]+>/g, "")
      .trim();

  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    const title = titleMatch ? decode(titleMatch[1]) : "";
    const link = linkMatch ? decode(linkMatch[1]) : "";
    if (!title) continue;

    items.push({
      title,
      link,
      pubDate: dateMatch ? decode(dateMatch[1]) : undefined,
      source: sourceMatch ? decode(sourceMatch[1]) : undefined,
    });
  }

  return items;
}

export function buildAngleOptions(topicTitle: string): AngleOption[] {
  const clean = topicTitle.trim() || "该热点";
  return [
    {
      id: "angle-practical",
      title: "普通人视角 / 实用价值",
      description: `讲清「${clean}」和普通人的关系，有什么可直接上手或借鉴的地方。`,
    },
    {
      id: "angle-contrarian",
      title: "反常识拆解 / 避坑真相",
      description: `跳出表面热闹，拆解「${clean}」背后被忽略的关键事实或争议点。`,
    },
    {
      id: "angle-compare",
      title: "横向对比 / 优缺点评测",
      description: `把「${clean}」与同类方案或历史案例对比，给出清晰结论。`,
    },
    {
      id: "angle-trend",
      title: "行业信号 / 未来趋势",
      description: `从「${clean}」延伸到更大的商业与社会变化，输出鲜明观点。`,
    },
  ];
}

export function getDefaultHotTopics(query = ""): HotTopic[] {
  const q = query.trim().toLowerCase();
  const curated: HotTopic[] = [
    {
      id: "hot-ai-agent",
      title: "AI Agent 走进日常办公：普通人也能搭自己的自动化助手",
      summary: "从信息搜集、写稿到跨软件执行，AI 正从对话工具演进为真正能干活的数字员工。",
      tag: "AI 科技",
      source: "全网热点",
      heat: "高热",
    },
    {
      id: "hot-business-solo",
      title: "一人公司与超级个体爆发：小团队如何用 AI 跑出高利润业务",
      summary: "内容获客 + 轻量化产品 + 自动化运营，正在重塑新一代创业者的成本结构。",
      tag: "商业财经",
      source: "全网热点",
      heat: "热门",
    },
    {
      id: "hot-tools-local",
      title: "反订阅疲劳：本地优先（Local-First）与买断制效率工具全面回潮",
      summary: "越来越多用户厌倦月月扣费的 SaaS，转向数据可控、轻量快速的本地工具。",
      tag: "效率工具",
      source: "全网热点",
      heat: "上升",
    },
    {
      id: "hot-consumer-shift",
      title: "理性消费与情绪价值并行：今年最容易出圈的新消费品牌有什么共同点",
      summary: "高溢价故事不再好讲，真正留住用户的是真实体验、透明定价与社区口碑。",
      tag: "消费趋势",
      source: "全网热点",
      heat: "热议",
    },
    {
      id: "hot-global-tech",
      title: "全球科技巨头新一轮硬件与端侧 AI 竞赛：手机、眼镜还是桌面设备？",
      summary: "算力与模型轻量化之后，下一代个人计算入口的争夺正在全面提速。",
      tag: "全球热点",
      source: "全网热点",
      heat: "高热",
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
      title: `热点追踪：${query.trim()} 最新动态与深度解读`,
      summary: `围绕「${query.trim()}」展开的热点选题，点击即可进入细分方向并大范围搜集多源消息。`,
      tag: "自定义搜索",
      source: "关键词生成",
      heat: "新热",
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
    `- 切入方向：${params.angle || "由你自动选择最有传播力的角度"}`,
    `- 内容形态：${getContentModeMeta(params.mode).name}`,
    "",
    "请按以下结构输出高密度素材（附带关键数据、案例或争议点）：",
    "1. 核心事实与最新进展（3-5 条）",
    "2. 社区/用户真实反馈与高频痛点（3 条）",
    "3. 可用于文章论证的数据、对比案例或金句（3 条）",
    "4. 建议重点核实或配图演示的 2-3 个细节",
  ].join("\n");
}

export function buildDraftPrompt(params: {
  project: ArticleProject;
  author: AuthorProfile;
}): string {
  const { project, author } = params;
  const modeMeta = getContentModeMeta(project.mode);
  const topic =
    project.activeTitle ||
    project.selectedHotTopic?.title ||
    project.topicKeyword ||
    "最新热点深度解读";
  const angle =
    project.selectedAngle ||
    project.angleInput ||
    "由 AI 自动挑选最有讨论度和传播力的切入角度";
  const intel =
    compileIntelToReference(project.intelItems ?? []) ||
    project.referenceInput ||
    "暂无额外补充素材，请结合你掌握的最新背景与常识深度展开。";

  return [
    `你是一位拥有高互动率的 X（Twitter）长文作者。`,
    `账号人设：${author.persona}（Handle：${author.handle}）`,
    `文风要求：${author.styleReference}`,
    "",
    `请根据以下信息，直接撰写一篇完整的 X 长文：`,
    `- 主题：${topic}`,
    `- 切入方向：${angle}`,
    `- 内容形态：${modeMeta.name}（${modeMeta.description}）`,
    "",
    `已收集的参考情报：`,
    intel,
    "",
    `请严格只返回一个 JSON 对象（不要加多余解释），格式如下：`,
    `{`,
    `  "titleCandidates": ["高点击标题1", "高点击标题2", "高点击标题3"],`,
    `  "activeTitle": "最推荐的主标题",`,
    `  "intro": "2-3 句抓人眼球的开头引言（Hook）",`,
    `  "sections": [`,
    `    { "heading": "一、小标题", "content": "具体段落正文（短句、有观点、有细节）", "imageCaption": "建议配图或红框截图说明（可选）" }`,
    `  ],`,
    `  "cta": "结尾总结与互动引导",`,
    `  "coverTitle": "适合 5:2 封面的简短大标题（15字以内）",`,
    `  "coverSubtitle": "封面副标题（25字以内）"`,
    `}`,
  ].join("\n");
}

export function parseDraftFromAIResponse(
  raw: string
): GeneratedDraftPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. Try JSON extraction (supports fenced ```json ... ``` or raw JSON)
  const jsonMatch =
    trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ??
    trimmed.match(/\{[\s\S]*\}/)?.[0];

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch) as Partial<GeneratedDraftPayload>;
      if (parsed && (parsed.activeTitle || (parsed.sections && parsed.sections.length > 0))) {
        const sections = Array.isArray(parsed.sections)
          ? parsed.sections
              .filter((s) => s && (s.heading || s.content))
              .map((s, idx) => ({
                heading: String(s.heading || `章节 ${idx + 1}`),
                content: String(s.content || ""),
                imageCaption: s.imageCaption ? String(s.imageCaption) : undefined,
              }))
          : [];
        const titleCandidates = Array.isArray(parsed.titleCandidates)
          ? parsed.titleCandidates.map(String).filter(Boolean)
          : [];
        const activeTitle = String(
          parsed.activeTitle || titleCandidates[0] || "AI 生成 X 长文"
        );
        return {
          titleCandidates:
            titleCandidates.length > 0 ? titleCandidates : [activeTitle],
          activeTitle,
          intro: String(parsed.intro || ""),
          sections:
            sections.length > 0
              ? sections
              : [{ heading: "一、核心内容", content: trimmed }],
          cta: String(parsed.cta || ""),
          coverTitle: parsed.coverTitle ? String(parsed.coverTitle) : undefined,
          coverSubtitle: parsed.coverSubtitle
            ? String(parsed.coverSubtitle)
            : undefined,
        };
      }
    } catch {
      // fall through to markdown parser
    }
  }

  // 2. Fallback: parse Markdown / plain text pasted from web AI
  const lines = trimmed.split(/\r?\n/);
  let activeTitle = "AI 生成 X 长文";
  const introLines: string[] = [];
  const sections: Array<{ heading: string; content: string }> = [];
  let currentSection: { heading: string; lines: string[] } | null = null;

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)/);
    const h2 = line.match(/^#{2,3}\s+(.+)/);
    if (h1 && activeTitle === "AI 生成 X 长文") {
      activeTitle = h1[1].trim();
      continue;
    }
    if (h2) {
      if (currentSection) {
        sections.push({
          heading: currentSection.heading,
          content: currentSection.lines.join("\n").trim(),
        });
      }
      currentSection = { heading: h2[1].trim(), lines: [] };
      continue;
    }
    if (currentSection) {
      currentSection.lines.push(line);
    } else if (line.trim()) {
      introLines.push(line.trim());
    }
  }
  if (currentSection) {
    sections.push({
      heading: currentSection.heading,
      content: currentSection.lines.join("\n").trim(),
    });
  }

  return {
    titleCandidates: [activeTitle],
    activeTitle,
    intro: introLines.join("\n"),
    sections:
      sections.length > 0
        ? sections
        : [{ heading: "一、正文内容", content: trimmed }],
    cta: "",
  };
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
