import type {
  AngleOption,
  ArticleProject,
  AuthorProfile,
  ContentMode,
  FormatSuggestion,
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
    `按下面的写作铁律，用第一人称帮我写一篇深度 X 长文（长文才有流量，正文尽量扎实写透，建议 1500 到 2500 字，分 4 到 5 个有力度的大段落展开，结合搜集到的正反观点与具体场景，不要水字数，不要整齐分点排比）。`,
    "",
    `【必须严格遵守的口吻与铁律】`,
    rules,
    "",
    `【选题信息】`,
    `主题：${topic}`,
    `方向：${angle}`,
    `形态：${modeMeta.name}`,
    "",
    `【已核实的全面情报（原文 / X 正反讨论 / Reddit / 数据视频，只基于真实事实写，禁止编造）】`,
    intel,
    "",
    `【输出格式】`,
    `严格只返回一个 JSON 对象，不要输出任何额外说明：`,
    `{`,
    `  "titleCandidates": ["不同角度高点击标题1", "反常识标题2", "冲突感标题3", "生活影响标题4"],`,
    `  "activeTitle": "最推荐的一句主标题（禁用间隔号）",`,
    `  "intro": "第一句直接戳读者或直接下判断，禁止任何铺垫表态，短句干练",`,
    `  "sections": [`,
    `    { "heading": "观点小标题（可短狠准）", "content": "深入展开这一大观点（300-500字，段间留空行，结合具体场景、正反交锋和事实依据，不要整齐排比）", "imageCaption": "建议配哪张真实截图或数据图（不要写文字卡）" }`,
    `  ],`,
    `  "cta": "一句冷静有力的结论收束，绝对不要写我打算或评论区互动提问",`,
    `  "firstReplyLinks": ["所有参考链接放这里，方便发在首评"],`,
    `  "coverTitle": "适合 5:2 封面的简短冲击大标题（15字以内）",`,
    `  "coverSubtitle": "一句补充副标题（25字以内）"`,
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
        `[${idx + 1}] (${item.source}${item.meta ? ` ${item.meta}` : ""}) ${
          item.title
        }\n${item.snippet}${item.url ? `\n出处：${item.url}` : ""}`
    )
    .join("\n\n");
}
