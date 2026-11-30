import type {
  AngleOption,
  ArticleProject,
  AuthorProfile,
  ContentMode,
  FormatSuggestion,
  HotTopic,
  IntelItem,
} from "@/types/workflow";
import {
  CHINESE_VOICE_RULES,
  DRAFT_PROMPT_EN,
  DRAFT_PROMPT_ZH,
  ENGLISH_VOICE_RULES,
  scriptRuleFor,
} from "@/lib/promptPacks";
import { DEFAULT_VOICE_RULES, sanitizeVoiceText } from "@/lib/styleRules";
import { convertToTraditional } from "@/lib/scriptConvert";
import { getContentModeMeta } from "@/lib/templates";

export interface GeneratedDraftPayload {
  titleCandidates: string[];
  activeTitle: string;
  titleZhGloss?: string;
  intro: string;
  introZhGloss?: string;
  sections: Array<{
    heading: string;
    headingZhGloss?: string;
    content: string;
    contentZhGloss?: string;
    imageCaption?: string;
  }>;
  cta: string;
  ctaZhGloss?: string;
  firstReplyLinks?: string[];
  coverTitle?: string;
  coverSubtitle?: string;
}

export const QUICK_HOTSPOT_TAGS = [
  "AI 模型",
  "时政",
  "股市财经",
  "软件工具",
  "Skill / Agent",
  "硬件科技",
  "开源生态",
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
      summary: descMatch ? decode(descMatch[1]) : undefined,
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
        summary: summaryMatch ? decode(summaryMatch[1]) : undefined,
        pubDate: dateMatch ? decode(dateMatch[1]) : undefined,
      });
    }
  }

  return items;
}

export function buildAngleOptions(topicTitle: string): AngleOption[] {
  const clean = topicTitle.trim() || "该主题";
  return [
    {
      id: "angle-praise",
      type: "praise",
      typeLabel: "推荐 看好",
      title: `力挺与推荐 为什么「${clean.slice(0, 20)}」值得立刻关注`,
      description: `正面拆解核心突破与真实红利，把最值得用的点讲透。`,
    },
    {
      id: "angle-oppose",
      type: "oppose",
      typeLabel: "对立 质疑",
      title: `反方泼冷水 拆穿「${clean.slice(0, 20)}」背后的隐患与泡沫`,
      description: `站在多数人的对立面，指出大家忽略的硬伤、代价或风险。`,
    },
    {
      id: "angle-review",
      type: "review",
      typeLabel: "测评 对比 教程",
      title: `深度实测与横向对比 把「${clean.slice(0, 20)}」拆明白`,
      description: `拿真实数据、竞品表现或完整实操步骤做硬核拆解。`,
    },
    {
      id: "angle-life",
      type: "life",
      typeLabel: "结合生活 个人影响",
      title: `落到普通人生活 「${clean.slice(0, 20)}」会怎么影响你我`,
      description: `不谈宏观空话，直接讲清对普通人工作、钱包和日常习惯的真实冲击。`,
    },
  ];
}

export function buildDefaultFormatSuggestions(
  topicTitle: string
): FormatSuggestion[] {
  const short = topicTitle.slice(0, 18) || "该主题";
  return [
    {
      id: "fmt-news",
      mode: "industry-news",
      title: "热点深度长文（高流量主推）",
      description: `围绕「${short}」写一篇 1800 字以上的深度长文，正反观点齐全，自带传播争论点。`,
    },
    {
      id: "fmt-review",
      mode: "tool-review",
      title: "硬核测评 / 对比教程",
      description: `结合真实截图、榜单数据与分步体验，给出明确结论和避坑建议。`,
    },
    {
      id: "fmt-rewrite",
      mode: "rewrite",
      title: "爆款翻写 / 尖锐短评",
      description: `提炼一手核心事实，用强观点和留白钩子打出高转发短长贴。`,
    },
    {
      id: "fmt-agent",
      mode: "agent-review",
      title: "Agent / Skill 实操拆解",
      description: `拆解具体工具或 Skill 的真实能力边界、适用场景与上手姿势。`,
    },
  ];
}

export function getDefaultHotTopics(query = ""): HotTopic[] {
  const q = query.trim().toLowerCase();
  const curated: HotTopic[] = [
    {
      id: "hot-openai-agents",
      title: "OpenAI 与 Anthropic 争夺桌面 Agent 入口 谁先把浏览器和本地文件接顺",
      zhSummary: "两大头部模型厂同步押注桌面级 Agent，直接接管浏览器和本地文件，第三方壳产品面临生死线。",
      summary: "官方更新频次明显加快，真正决定留存的不是跑分而是日常任务稳定性",
      recommendScore: 96,
      tag: "AI 模型",
      source: "OpenAI",
      channel: "english",
      url: "https://openai.com/news/",
      heat: "推荐 96",
    },
    {
      id: "hot-chip-policy",
      title: "Nvidia hits pause on chip shipments to Southeast Asia",
      zhSummary: "英伟达暂停部分东南亚地区 AI 芯片出货，涉及算力合规审查与供应链重组，直接牵动全球算力股与云厂成本。",
      summary: "英伟达芯片出口合规审查升级，东南亚数据中心建设节奏与算力供给受冲击",
      recommendScore: 94,
      tag: "时政",
      source: "Reuters Technology",
      channel: "english",
      url: "https://www.reuters.com/technology/",
      heat: "推荐 94",
    },
    {
      id: "hot-x-grok-hot",
      title: "X 英文区热议 AI 编程从补全进入后台自主交付时代",
      zhSummary: "X 上大量独立开发者晒出后台 Agent 自动跑通全流程的实测，争论焦点集中在代码质量失控与初级岗位缩水。",
      summary: "Grok 实时监测到 X 上关于自主 Agent 替代外包与初级开发的正反大讨论",
      recommendScore: 92,
      tag: "Skill / Agent",
      source: "X-Grok 热点",
      channel: "x-grok",
      url: "https://grok.com",
      heat: "推荐 92",
    },
    {
      id: "hot-lmarena-rank",
      title: "LMArena 盲测榜与 Artificial Analysis 性价比榜出现明显分叉",
      zhSummary: "盲测口碑第一的模型与速度/价格最优模型不再重合，实测榜单数据直接打脸多家厂商的发布会宣传。",
      summary: "体感第一的模型未必是速度最快的模型，实测数据打脸不少营销宣传",
      recommendScore: 90,
      tag: "AI 模型",
      source: "Artificial Analysis",
      channel: "leaderboards",
      url: "https://artificialanalysis.ai/",
      heat: "推荐 90",
    },
    {
      id: "hot-stock-ai-capex",
      title: "美股科技巨头 AI 资本开支再创新高 华尔街开始追问真实回报率",
      zhSummary: "微软、谷歌、Meta 持续砸钱买卡建机房，但软件订阅收入增速放缓，股市对纯算力叙事出现分歧。",
      summary: "算力投入与商业化变现的时间差成为本季度科技股最大博弈点",
      recommendScore: 89,
      tag: "股市财经",
      source: "TechCrunch AI",
      channel: "english",
      url: "https://techcrunch.com/category/artificial-intelligence/",
      heat: "推荐 89",
    },
    {
      id: "hot-betteropc",
      title: "BetterOPC 中文区热议 一人公司如何靠固定信源与 Skill 稳定日更",
      zhSummary: "中文区创作者实测分享：决定账号涨粉的不是换最强模型，而是把找料、核查、去 AI 腔做成固定流水线。",
      summary: "中文社区真实实操反馈，省时间的关键是把信源和写作流程固定下来",
      recommendScore: 88,
      tag: "Skill / Agent",
      source: "BetterOPC",
      channel: "chinese",
      url: "https://betteropc.com",
      heat: "推荐 88",
    },
    {
      id: "hot-youtube-review",
      title: "YouTube 头部科技频道深度横评 2026 主流本地 AI 工具与隐私边界",
      zhSummary: "多位百万粉科技博主实测本地优先软件与云端订阅工具的真实差距，评论区集中吐槽 SaaS 订阅通胀。",
      summary: "视频实测对比本地部署与云端工具的延迟、成本与数据控制权",
      recommendScore: 86,
      tag: "软件工具",
      source: "YouTube 科技",
      channel: "youtube",
      url: "https://www.youtube.com/results?search_query=AI+local+first+tools+review",
      heat: "推荐 86",
    },
    {
      id: "hot-reddit-localllama",
      title: "Reddit r/LocalLLaMA 爆帖 开源小模型量化后在消费级 Mac 上跑出惊喜效果",
      zhSummary: "Reddit 开源社区实测最新量化权重在普通 MacBook 上的推理速度，引发关于还要不要付月费订阅的大讨论。",
      summary: "社区实测数据与避坑配置汇总，正反观点非常集中",
      recommendScore: 85,
      tag: "开源生态",
      source: "Reddit",
      channel: "reddit",
      url: "https://www.reddit.com/r/LocalLLaMA/",
      heat: "推荐 85",
    },
    {
      id: "hot-verge-hardware",
      title: "The Verge 关注 端侧 AI 硬件新一轮混战 手机与眼镜谁能成为默认入口",
      zhSummary: "系统级硬件厂商正试图绕过第三方 App 直接承接用户意图，硬件形态之争直接影响软件生态分发权。",
      summary: "手机厂商和操作系统方都在抢默认助手位置，第三方 App 生存空间被挤压",
      recommendScore: 83,
      tag: "硬件科技",
      source: "The Verge AI",
      channel: "english",
      url: "https://www.theverge.com/ai-artificial-intelligence",
      heat: "推荐 83",
    },
  ];

  const sorted = [...curated].sort((a, b) => b.recommendScore - a.recommendScore);
  if (!q) return sorted;
  const matched = sorted.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      t.zhSummary.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q) ||
      t.source.toLowerCase().includes(q)
  );
  if (matched.length > 0) return matched;
  return [
    {
      id: `hot-custom-${Date.now()}`,
      title: `${query.trim()} 最新动态与深度追踪`,
      zhSummary: `围绕「${query.trim()}」展开的热点选题，选中后由 AI 定制切入点并全网拉取正反观点与素材。`,
      summary: `围绕「${query.trim()}」展开追踪`,
      recommendScore: 90,
      tag: query.trim(),
      source: "关键词追踪",
      channel: "chinese",
      heat: "推荐 90",
    },
    ...sorted.slice(0, 5),
  ];
}

export function buildIntelPrompt(params: {
  topic: string;
  angle: string;
  mode: ContentMode;
  providerName: string;
}): string {
  return [
    `帮我围绕以下选题做全面情报搜集（适配 ${params.providerName}）：`,
    `主题：${params.topic}`,
    `方向：${params.angle || "直接找出最有争议或最严重的变化"}`,
    `形态：${getContentModeMeta(params.mode).name}`,
    "",
    "请按以下 5 个维度搜集真实可核实资料（绝不编造）：",
    "1. 原文核心内容与官方出处链接",
    "2. X (Twitter) 正方支持观点与代表性讨论",
    "3. X (Twitter) 反方质疑 / 泼冷水观点",
    "4. Reddit 社区真实用户反馈与吐槽",
    "5. 可核查的数据数字、YouTube 视频或值得截真实图的页面链接",
  ].join("\n");
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (out, [key, val]) => out.replaceAll(`{{${key}}}`, val),
    template
  );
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

  const audience = project.targetAudience ?? "zh-CN";
  const customRules = author.voiceRules?.trim();

  if (audience === "en") {
    return fillTemplate(DRAFT_PROMPT_EN, {
      VOICE_RULES_EN: ENGLISH_VOICE_RULES,
      TOPIC: topic,
      ANGLE: angle,
      MODE_NAME: modeMeta.name,
      INTEL: intel,
    });
  }

  const zhVoice =
    customRules && customRules !== DEFAULT_VOICE_RULES.trim()
      ? `${CHINESE_VOICE_RULES}\n\n【补充个人风格】\n${customRules}`
      : CHINESE_VOICE_RULES;

  return fillTemplate(DRAFT_PROMPT_ZH, {
    SCRIPT_RULE: scriptRuleFor(audience === "zh-TW" ? "zh-TW" : "zh-CN"),
    VOICE_RULES_ZH: zhVoice,
    TOPIC: topic,
    ANGLE: angle,
    MODE_NAME: modeMeta.name,
    INTEL: intel,
  });
}

function extractParagraphBlock(raw: unknown): {
  text: string;
  zhGloss?: string;
  imageCaption?: string;
} {
  if (typeof raw === "string") {
    return { text: sanitizeVoiceText(raw) };
  }
  if (raw && typeof raw === "object") {
    const obj = raw as {
      paragraphs?: Array<{
        en?: string;
        text?: string;
        zhGloss?: string;
        imageMarker?: string;
        imageCaption?: string;
      }>;
    };
    if (Array.isArray(obj.paragraphs)) {
      const bodyLines: string[] = [];
      const glossLines: string[] = [];
      let firstCaption: string | undefined;
      for (const p of obj.paragraphs) {
        const body = sanitizeVoiceText(String(p.en ?? p.text ?? ""));
        if (body) bodyLines.push(body);
        if (p.imageMarker?.trim()) {
          bodyLines.push(p.imageMarker.trim());
        }
        if (p.zhGloss?.trim()) {
          glossLines.push(sanitizeVoiceText(p.zhGloss));
        }
        if (!firstCaption && p.imageCaption?.trim()) {
          firstCaption = sanitizeVoiceText(p.imageCaption);
        }
      }
      return {
        text: bodyLines.join("\n\n"),
        zhGloss: glossLines.length > 0 ? glossLines.join("\n") : undefined,
        imageCaption: firstCaption,
      };
    }
  }
  return { text: "" };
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
      const parsed = JSON.parse(jsonMatch) as Record<string, unknown>;
      const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
      if (parsed && (parsed.activeTitle || rawSections.length > 0)) {
        const sections = rawSections
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
          .map((s) => {
            const paraBlock = Array.isArray(s.paragraphs)
              ? extractParagraphBlock({ paragraphs: s.paragraphs })
              : {
                  text: sanitizeVoiceText(String(s.content || "")),
                  zhGloss: s.contentZhGloss
                    ? sanitizeVoiceText(String(s.contentZhGloss))
                    : undefined,
                  imageCaption: s.imageCaption
                    ? sanitizeVoiceText(String(s.imageCaption))
                    : undefined,
                };
            return {
              heading: sanitizeVoiceText(String(s.heading || "")),
              headingZhGloss: s.headingZhGloss
                ? sanitizeVoiceText(String(s.headingZhGloss))
                : undefined,
              content: paraBlock.text,
              contentZhGloss: paraBlock.zhGloss,
              imageCaption:
                paraBlock.imageCaption ||
                (s.imageCaption ? sanitizeVoiceText(String(s.imageCaption)) : undefined),
            };
          })
          .filter((s) => s.heading || s.content);

        const titleCandidates = Array.isArray(parsed.titleCandidates)
          ? parsed.titleCandidates
              .map((t) => sanitizeVoiceText(String(t)))
              .filter(Boolean)
          : [];
        const activeTitle = sanitizeVoiceText(
          String(parsed.activeTitle || titleCandidates[0] || "未命名草稿")
        );

        const introBlock = extractParagraphBlock(parsed.intro);
        const ctaBlock = extractParagraphBlock(parsed.cta);

        const sourceUrls = Array.isArray(parsed.sources)
          ? (parsed.sources as Array<{ url?: string }>)
              .map((s) => String(s?.url || "").trim())
              .filter(Boolean)
          : [];
        const replyLinks = Array.isArray(parsed.firstReplyLinks)
          ? parsed.firstReplyLinks.map(String).filter(Boolean)
          : [];
        const mergedLinks = Array.from(new Set([...replyLinks, ...sourceUrls]));

        return {
          titleCandidates:
            titleCandidates.length > 0 ? titleCandidates : [activeTitle],
          activeTitle,
          titleZhGloss: parsed.titleZhGloss
            ? sanitizeVoiceText(String(parsed.titleZhGloss))
            : undefined,
          intro: introBlock.text,
          introZhGloss: introBlock.zhGloss,
          sections:
            sections.length > 0
              ? sections
              : [{ heading: "", content: sanitizeVoiceText(trimmed) }],
          cta: ctaBlock.text,
          ctaZhGloss: ctaBlock.zhGloss,
          firstReplyLinks: mergedLinks,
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
        `[${idx + 1}] (${item.source}${item.meta ? ` ${item.meta}` : ""}) ${
          item.title
        }\n${item.snippet}${item.url ? `\n出处：${item.url}` : ""}`
    )
    .join("\n\n");
}

export function buildAutoFilledDraft(
  project: ArticleProject
): GeneratedDraftPayload {
  const hot = project.selectedHotTopic;
  const rawTopic = hot?.title || project.topicKeyword || "最新热点追踪";
  const hasZhInRaw = /[\u4e00-\u9fa5]/.test(rawTopic);
  const zhCore = (
    hot?.zhSummary && /[\u4e00-\u9fa5]/.test(hot.zhSummary)
      ? hot.zhSummary.split(/[。！？]/)[0]
      : hasZhInRaw
      ? rawTopic
      : `关于「${rawTopic.slice(0, 36)}」的最新一线动态`
  )
    .replace(/^英文一手热点（[^）]+）：/, "")
    .replace(/^中文热点快讯（[^）]+）：/, "")
    .replace(/·/g, " ")
    .trim();

  const shortCore = zhCore.slice(0, 26);
  const angle = (project.selectedAngle || project.angleInput || "").replace(
    /·/g,
    " "
  );

  const selectedIntel = (project.intelItems ?? []).filter((i) => i.selected);
  const proIntel = selectedIntel.filter(
    (i) => i.source === "X 正方" || i.source === "新闻资讯" || i.source === "Hacker News"
  );
  const conIntel = selectedIntel.filter(
    (i) => i.source === "X 反方" || i.source === "Reddit"
  );
  const extraIntel = selectedIntel.filter(
    (i) => !proIntel.includes(i) && !conIntel.includes(i)
  );

  const titleCandidates = [
    `${shortCore} 这事比表面严重得多`,
    `别只看热闹 ${shortCore} 背后真正变天的是什么`,
    `我扒完一手出处后对「${shortCore.slice(0, 14)}」的真实判断`,
    `${shortCore} 对普通人和行业到底意味着什么`,
  ].map(sanitizeVoiceText);

  const intro = sanitizeVoiceText(
    `${zhCore}。${
      angle ? `我顺着「${angle}」把一手出处和社区讨论翻了一遍，` : "我把一手出处和正反讨论翻了一遍，"
    }结论很明确：这不是一次常规更新，而是格局直接改写的信号。`
  );

  const formatIntelLines = (list: IntelItem[], fallback: string) =>
    list.length > 0
      ? list
          .slice(0, 3)
          .map((item) => `${item.title}：${item.snippet}`)
          .join("\n\n")
      : fallback;

  const sections: GeneratedDraftPayload["sections"] = [
    {
      heading: "先看核实过的一手事实",
      content: sanitizeVoiceText(
        formatIntelLines(
          proIntel.length > 0 ? proIntel : selectedIntel,
          `${zhCore}。原始报道与官方出处已经给出明确信号，接下来会直接影响上下游成本和产品节奏。`
        )
      ),
      imageCaption: hot?.source ? `建议截取 ${hot.source} 原文关键段落或数据图` : "建议配一手原文截图",
    },
    {
      heading: "社区正反交锋 反对者到底在担心什么",
      content: sanitizeVoiceText(
        formatIntelLines(
          conIntel,
          `支持者看到的是效率与先发红利，但反对声音集中在落地成本、合规风险以及短期过度炒作。把两边论据放一起看，真正的分歧在于谁来承担试错代价。`
        )
      ),
      imageCaption: "建议截取 X 或 Reddit 高赞正反评论合图",
    },
    {
      heading: "落到具体场景 对你我的真实影响",
      content: sanitizeVoiceText(
        formatIntelLines(
          extraIntel,
          `放到日常工作流和真实决策里看，这件事最直接的影响不是多了一个新名词，而是旧做法的性价比开始快速掉队。提前把信源和工具链换掉的人会先拿到红利。`
        )
      ),
      imageCaption: "建议配真实实测或对比数据截图",
    },
  ];

  const cta = sanitizeVoiceText(
    "风向已经变了，继续按老一套观望只会越落越远。"
  );

  const links = Array.from(
    new Set(
      [
        hot?.url,
        ...selectedIntel.map((i) => i.url),
        ...(project.firstReplyLinks ?? []),
      ].filter((u): u is string => Boolean(u))
    )
  );

  const rawPayload: GeneratedDraftPayload = {
    titleCandidates,
    activeTitle: titleCandidates[0],
    intro,
    sections,
    cta,
    firstReplyLinks: links,
    coverTitle: shortCore.slice(0, 16),
    coverSubtitle: angle ? angle.slice(0, 24) : "一手出处核查与真实判断",
  };

  if (project.targetAudience === "zh-TW") {
    return {
      ...rawPayload,
      titleCandidates: rawPayload.titleCandidates.map(convertToTraditional),
      activeTitle: convertToTraditional(rawPayload.activeTitle),
      intro: convertToTraditional(rawPayload.intro),
      sections: rawPayload.sections.map((s) => ({
        heading: convertToTraditional(s.heading),
        content: convertToTraditional(s.content),
        imageCaption: s.imageCaption
          ? convertToTraditional(s.imageCaption)
          : undefined,
      })),
      cta: convertToTraditional(rawPayload.cta),
      coverTitle: rawPayload.coverTitle
        ? convertToTraditional(rawPayload.coverTitle)
        : undefined,
      coverSubtitle: rawPayload.coverSubtitle
        ? convertToTraditional(rawPayload.coverSubtitle)
        : undefined,
    };
  }

  return rawPayload;
}
