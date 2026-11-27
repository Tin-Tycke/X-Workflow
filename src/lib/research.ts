import type {
  AngleOption,
  ArticleProject,
  AuthorProfile,
  ContentMode,
  HotTopic,
  IntelItem,
} from "@/types/workflow";
import { DEFAULT_VOICE_RULES, sanitizeVoiceText } from "@/lib/styleRules";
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
  firstReplyLinks?: string[];
  coverTitle?: string;
  coverSubtitle?: string;
}

export const QUICK_HOTSPOT_TAGS = [
  "OpenAI",
  "Anthropic",
  "DeepMind",
  "AI Agent",
  "开源模型",
  "商业财经",
  "硬件端侧",
];

export function parseRssItems(
  xml: string,
  limit = 6
): Array<{
  title: string;
  link: string;
  summary?: string;
  pubDate?: string;
  source?: string;
}> {
  const items: Array<{
    title: string;
    link: string;
    summary?: string;
    pubDate?: string;
    source?: string;
  }> = [];

  const decode = (str: string) =>
    str
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#8217;/g, "'")
      .replace(/&#8220;|&#8221;/g, '"')
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  // Support both RSS <item> and Atom <entry>
  const rssRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = rssRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
    const dateMatch = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    const title = titleMatch ? decode(titleMatch[1]) : "";
    const link = linkMatch ? decode(linkMatch[1]) : "";
    if (!title) continue;

    items.push({
      title,
      link,
      summary: descMatch ? decode(descMatch[1]).slice(0, 140) : undefined,
      pubDate: dateMatch ? decode(dateMatch[1]) : undefined,
      source: sourceMatch ? decode(sourceMatch[1]) : undefined,
    });
  }

  if (items.length === 0) {
    const atomRegex = /<entry>([\s\S]*?)<\/entry>/gi;
    while ((match = atomRegex.exec(xml)) !== null && items.length < limit) {
      const block = match[1];
      const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const linkHrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      const summaryMatch =
        block.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i) ||
        block.match(/<content[^>]*>([\s\S]*?)<\/content>/i);
      const dateMatch =
        block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) ||
        block.match(/<published[^>]*>([\s\S]*?)<\/published>/i);

      const title = titleMatch ? decode(titleMatch[1]) : "";
      const link = linkHrefMatch ? linkHrefMatch[1].trim() : "";
      if (!title) continue;

      items.push({
        title,
        link,
        summary: summaryMatch ? decode(summaryMatch[1]).slice(0, 140) : undefined,
        pubDate: dateMatch ? decode(dateMatch[1]) : undefined,
      });
    }
  }

  return items;
}

export function buildAngleOptions(topicTitle: string): AngleOption[] {
  const clean = topicTitle.trim() || "该热点";
  return [
    {
      id: "angle-judgment",
      title: "直接下判断 指出严重在哪",
      description: `不复述新闻，直接判断「${clean}」真正改变格局的地方在哪里。`,
    },
    {
      id: "angle-reality",
      title: "泼冷水 拆穿过度吹捧",
      description: `针对「${clean}」里大家跟风吹的部分，拿出真实边界和硬伤。`,
    },
    {
      id: "angle-workflow",
      title: "落到真实使用场景",
      description: `不讲空概念，只写「${clean}」放进我自己的日常工作流里到底有没有用。`,
    },
    {
      id: "angle-compare",
      title: "拿数据榜单直接对比",
      description: `对照 Artificial Analysis 和 LMArena 的实测数字，把「${clean}」和竞品摆在一起看。`,
    },
  ];
}

export function getDefaultHotTopics(query = ""): HotTopic[] {
  const q = query.trim().toLowerCase();
  const curated: HotTopic[] = [
    {
      id: "hot-openai-agents",
      title: "OpenAI 与 Anthropic 争夺桌面 Agent 入口 谁先把浏览器和本地文件接顺",
      summary: "官方更新频次明显加快，真正决定留存的不是跑分而是日常任务稳定性",
      tag: "OpenAI",
      source: "OpenAI",
      category: "official-labs",
      url: "https://openai.com/news/",
      heat: "官方",
    },
    {
      id: "hot-anthropic-claude",
      title: "Anthropic 工程团队公开长任务 Agent 实践 多步骤失败率怎么压下来",
      summary: "一手工程博客拆解上下文管理与工具调用回退策略，适合直接拿来对照实操",
      tag: "Anthropic",
      source: "Anthropic",
      category: "official-labs",
      url: "https://www.anthropic.com/news",
      heat: "官方",
    },
    {
      id: "hot-deepmind-gemini",
      title: "Google DeepMind 多模态推理提速 长视频与代码库一次性吞下",
      summary: "延迟和价格同时往下压，原本跑不动的全量资料核查现在能直接做",
      tag: "DeepMind",
      source: "Google DeepMind",
      category: "official-labs",
      url: "https://deepmind.google/discover/blog/",
      heat: "官方",
    },
    {
      id: "hot-lmarena-rank",
      title: "LMArena 盲测榜与 Artificial Analysis 性价比榜出现明显分叉",
      summary: "体感第一的模型未必是速度最快的模型，实测数据打脸不少营销宣传",
      tag: "数据榜单",
      source: "Artificial Analysis",
      category: "leaderboards",
      url: "https://artificialanalysis.ai/",
      heat: "榜单",
    },
    {
      id: "hot-tc-ai",
      title: "TechCrunch AI 追踪 硅谷 AI 创业公司估值分化 没真实留存的套壳开始掉队",
      summary: "投资人不再为 Demo 买单，企业采购更看重能否直接替代人工环节",
      tag: "商业财经",
      source: "TechCrunch AI",
      category: "flash-media",
      url: "https://techcrunch.com/category/artificial-intelligence/",
      heat: "快讯",
    },
    {
      id: "hot-verge-ai",
      title: "The Verge AI 关注 端侧硬件与系统级 AI 入口新一轮混战",
      summary: "手机厂商和操作系统方都在抢默认助手位置，第三方 App 生存空间被挤压",
      tag: "硬件端侧",
      source: "The Verge AI",
      category: "flash-media",
      url: "https://www.theverge.com/ai-artificial-intelligence",
      heat: "快讯",
    },
    {
      id: "hot-decoder-open",
      title: "The Decoder 汇总 开源权重模型逼近闭源旗舰 本地部署门槛继续下降",
      summary: "小参数模型在垂直任务上的表现已经够用，隐私敏感场景开始回流本地",
      tag: "开源模型",
      source: "The Decoder",
      category: "flash-media",
      url: "https://the-decoder.com/",
      heat: "快讯",
    },
    {
      id: "hot-betteropc",
      title: "BetterOPC 中文区热议 一人公司与个人开发者如何搭低成本 AI 信息流",
      summary: "从中文社区真实实操反馈看，省时间的不是换模型而是把信源和写作流程固定下来",
      tag: "中文区",
      source: "BetterOPC",
      category: "chinese",
      url: "https://betteropc.com",
      heat: "中文",
    },
    {
      id: "hot-tldr-ai",
      title: "TLDR AI 与 Import AI 周度捡漏 被 X 时间线刷掉的几项关键论文与开源发布",
      summary: "适合每天扫一眼捡漏，核对原始论文链接与基准测试数字",
      tag: "通讯聚合",
      source: "TLDR AI",
      category: "newsletters",
      url: "https://tldr.tech/ai",
      heat: "聚合",
    },
    {
      id: "hot-xai-grok",
      title: "xAI 持续强化 X 平台实时信息检索 英文区一手快讯速度领先传统媒体",
      summary: "媒体大多跟在 X 后面报，用官方信源和榜单反查出处最稳妥",
      tag: "AI Agent",
      source: "xAI",
      category: "official-labs",
      url: "https://x.ai/news",
      heat: "官方",
    },
  ];

  if (!q) return curated;
  const matched = curated.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q) ||
      t.source.toLowerCase().includes(q)
  );
  if (matched.length > 0) return matched;
  return [
    {
      id: `hot-custom-${Date.now()}`,
      title: `${query.trim()} 最新动态与一手核实`,
      summary: `围绕「${query.trim()}」展开追踪，进入下一步大范围拉取官方与媒体出处`,
      tag: "自定义搜索",
      source: "关键词追踪",
      heat: "追踪",
    },
    ...curated.slice(0, 5),
  ];
}

export function buildIntelPrompt(params: {
  topic: string;
  angle: string;
  mode: ContentMode;
  providerName: string;
}): string {
  return [
    `帮我核查以下选题的一手出处与真实信息（适配 ${params.providerName}）：`,
    `主题：${params.topic}`,
    `方向：${params.angle || "直接找出最有争议或最严重的变化"}`,
    `形态：${getContentModeMeta(params.mode).name}`,
    "",
    "要求：",
    "1. 只给真实可核实的官方发布、媒体原链接、榜单数字，绝不编造",
    "2. 列出 3-5 条关键事实并附原始出处",
    "3. 指出这件事真正有什么用、严重在哪、存在什么争议或短板",
    "4. 列出最值得去截真实图的 2-3 个页面链接",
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
    "最新热点";
  const angle =
    project.selectedAngle ||
    project.angleInput ||
    "直接下鲜明判断，把最严重或最有用的点说透";
  const intel =
    compileIntelToReference(project.intelItems ?? []) ||
    project.referenceInput ||
    "无额外素材，严格只写已知的真实公开事实，不要编造体验或数字。";

  const rules = author.voiceRules?.trim() || DEFAULT_VOICE_RULES;

  return [
    `按下面的写作铁律，用第一人称帮我写一篇 X 帖子或长文。`,
    "",
    `【必须严格遵守的口吻与铁律】`,
    rules,
    "",
    `【选题信息】`,
    `主题：${topic}`,
    `方向：${angle}`,
    `形态：${modeMeta.name}`,
    "",
    `【已核实的参考情报（只基于这些真实事实写，禁止编造未提供的体验和数字）】`,
    intel,
    "",
    `【输出格式】`,
    `严格只返回一个 JSON 对象，不要输出任何额外说明：`,
    `{`,
    `  "titleCandidates": ["短狠准标题1", "短狠准标题2", "短狠准标题3"],`,
    `  "activeTitle": "最推荐的一句主标题（禁用间隔号）",`,
    `  "intro": "第一句直接戳读者或直接下判断，禁止任何铺垫表态，短句干练",`,
    `  "sections": [`,
    `    { "heading": "", "content": "不要整齐分点和排比，直接用自然段落和具体场景举例讲清机制和影响（每段之间留空行）", "imageCaption": "建议去哪里截真实图（不要写文字卡）" }`,
    `  ],`,
    `  "cta": "一句冷静有力的结论收束，绝对不要写我打算或评论区互动提问",`,
    `  "firstReplyLinks": ["所有参考链接放这里，方便发在首评"],`,
    `  "coverTitle": "简短封面标题（如不需要封面可留空）",`,
    `  "coverSubtitle": ""`,
    `}`,
  ].join("\n");
}

export function parseDraftFromAIResponse(
  raw: string
): GeneratedDraftPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const jsonMatch =
    trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ??
    trimmed.match(/\{[\s\S]*\}/)?.[0];

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch) as Partial<GeneratedDraftPayload>;
      if (
        parsed &&
        (parsed.activeTitle || (parsed.sections && parsed.sections.length > 0))
      ) {
        const sections = Array.isArray(parsed.sections)
          ? parsed.sections
              .filter((s) => s && (s.heading || s.content))
              .map((s) => ({
                heading: sanitizeVoiceText(String(s.heading || "")),
                content: sanitizeVoiceText(String(s.content || "")),
                imageCaption: s.imageCaption
                  ? sanitizeVoiceText(String(s.imageCaption))
                  : undefined,
              }))
          : [];
        const titleCandidates = Array.isArray(parsed.titleCandidates)
          ? parsed.titleCandidates
              .map((t) => sanitizeVoiceText(String(t)))
              .filter(Boolean)
          : [];
        const activeTitle = sanitizeVoiceText(
          String(parsed.activeTitle || titleCandidates[0] || "未命名草稿")
        );
        const firstReplyLinks = Array.isArray(parsed.firstReplyLinks)
          ? parsed.firstReplyLinks.map(String).filter(Boolean)
          : [];

        return {
          titleCandidates:
            titleCandidates.length > 0 ? titleCandidates : [activeTitle],
          activeTitle,
          intro: sanitizeVoiceText(String(parsed.intro || "")),
          sections:
            sections.length > 0
              ? sections
              : [{ heading: "", content: sanitizeVoiceText(trimmed) }],
          cta: sanitizeVoiceText(String(parsed.cta || "")),
          firstReplyLinks,
          coverTitle: parsed.coverTitle
            ? sanitizeVoiceText(String(parsed.coverTitle))
            : undefined,
          coverSubtitle: parsed.coverSubtitle
            ? sanitizeVoiceText(String(parsed.coverSubtitle))
            : undefined,
        };
      }
    } catch {
      // fall through
    }
  }

  const lines = trimmed.split(/\r?\n/);
  let activeTitle = "未命名草稿";
  const introLines: string[] = [];
  const sections: Array<{ heading: string; content: string }> = [];
  let currentSection: { heading: string; lines: string[] } | null = null;

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)/);
    const h2 = line.match(/^#{2,3}\s+(.+)/);
    if (h1 && activeTitle === "未命名草稿") {
      activeTitle = sanitizeVoiceText(h1[1]);
      continue;
    }
    if (h2) {
      if (currentSection) {
        sections.push({
          heading: sanitizeVoiceText(currentSection.heading),
          content: sanitizeVoiceText(currentSection.lines.join("\n")),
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
      heading: sanitizeVoiceText(currentSection.heading),
      content: sanitizeVoiceText(currentSection.lines.join("\n")),
    });
  }

  return {
    titleCandidates: [activeTitle],
    activeTitle,
    intro: sanitizeVoiceText(introLines.join("\n")),
    sections:
      sections.length > 0
        ? sections
        : [{ heading: "", content: sanitizeVoiceText(trimmed) }],
    cta: "",
    firstReplyLinks: [],
  };
}

export function compileIntelToReference(items: IntelItem[]): string {
  const selected = items.filter((item) => item.selected);
  if (selected.length === 0) return "";
  return selected
    .map(
      (item, idx) =>
        `[${idx + 1}] (${item.source}) ${item.title}\n${item.snippet}${
          item.url ? `\n出处：${item.url}` : ""
        }`
    )
    .join("\n\n");
}
