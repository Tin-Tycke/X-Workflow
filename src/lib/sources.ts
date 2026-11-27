import type { TrendChannel } from "@/types/workflow";

export type SourceCategory =
  | "flash-media"
  | "official-labs"
  | "leaderboards"
  | "newsletters"
  | "chinese";

export interface CuratedSource {
  id: string;
  name: string;
  url: string;
  rssUrl?: string;
  category: SourceCategory;
  categoryLabel: string;
  channel: Exclude<TrendChannel, "all">;
  note?: string;
}

export const TREND_CHANNELS: Array<{
  id: TrendChannel;
  label: string;
}> = [
  { id: "all", label: "全部" },
  { id: "english", label: "英文区" },
  { id: "chinese", label: "中文区" },
  { id: "youtube", label: "YouTube" },
  { id: "reddit", label: "Reddit" },
  { id: "x-grok", label: "X-Grok" },
  { id: "leaderboards", label: "榜单与开源" },
];

export const CURATED_SOURCES: CuratedSource[] = [
  // 英文区 - 快讯媒体
  {
    id: "techcrunch-ai",
    name: "TechCrunch AI",
    url: "https://techcrunch.com/category/artificial-intelligence/",
    rssUrl: "https://techcrunch.com/category/artificial-intelligence/feed/",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
  },
  {
    id: "the-verge-ai",
    name: "The Verge AI",
    url: "https://www.theverge.com/ai-artificial-intelligence",
    rssUrl: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
  },
  {
    id: "ars-technica-ai",
    name: "Ars Technica AI",
    url: "https://arstechnica.com/ai/",
    rssUrl: "https://feeds.arstechnica.com/arstechnica/technology-lab",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
  },
  {
    id: "the-decoder",
    name: "The Decoder",
    url: "https://the-decoder.com/",
    rssUrl: "https://the-decoder.com/feed/",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
  },
  {
    id: "venturebeat-ai",
    name: "VentureBeat AI",
    url: "https://venturebeat.com/ai",
    rssUrl: "https://venturebeat.com/category/ai/feed/",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
  },
  {
    id: "reuters-tech",
    name: "Reuters Technology",
    url: "https://www.reuters.com/technology/",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
  },
  {
    id: "the-information",
    name: "The Information",
    url: "https://www.theinformation.com/",
    category: "flash-media",
    categoryLabel: "快讯媒体",
    channel: "english",
    note: "付费墙 独家最多",
  },

  // 英文区 - 实验室官方
  {
    id: "openai-news",
    name: "OpenAI",
    url: "https://openai.com/news/",
    rssUrl: "https://openai.com/news/rss.xml",
    category: "official-labs",
    categoryLabel: "实验室官方",
    channel: "english",
  },
  {
    id: "anthropic-news",
    name: "Anthropic",
    url: "https://www.anthropic.com/news",
    category: "official-labs",
    categoryLabel: "实验室官方",
    channel: "english",
  },
  {
    id: "deepmind-blog",
    name: "Google DeepMind",
    url: "https://deepmind.google/discover/blog/",
    rssUrl: "https://deepmind.google/blog/rss.xml",
    category: "official-labs",
    categoryLabel: "实验室官方",
    channel: "english",
  },
  {
    id: "meta-ai",
    name: "Meta AI",
    url: "https://ai.meta.com/blog/",
    category: "official-labs",
    categoryLabel: "实验室官方",
    channel: "english",
  },
  {
    id: "mistral-news",
    name: "Mistral",
    url: "https://mistral.ai/news",
    category: "official-labs",
    categoryLabel: "实验室官方",
    channel: "english",
  },
  {
    id: "xai-news",
    name: "xAI",
    url: "https://x.ai/news",
    category: "official-labs",
    categoryLabel: "实验室官方",
    channel: "x-grok",
  },

  // 榜单与开源
  {
    id: "artificial-analysis",
    name: "Artificial Analysis",
    url: "https://artificialanalysis.ai/",
    category: "leaderboards",
    categoryLabel: "数据榜单",
    channel: "leaderboards",
    note: "核速度与成本数字",
  },
  {
    id: "lmarena",
    name: "LMArena",
    url: "https://lmarena.ai/leaderboard",
    category: "leaderboards",
    categoryLabel: "数据榜单",
    channel: "leaderboards",
    note: "核盲测排名",
  },
  {
    id: "hacker-news",
    name: "Hacker News",
    url: "https://news.ycombinator.com/",
    category: "leaderboards",
    categoryLabel: "数据榜单",
    channel: "leaderboards",
  },

  // 英文区 - 通讯聚合
  {
    id: "tldr-ai",
    name: "TLDR AI",
    url: "https://tldr.tech/ai",
    category: "newsletters",
    categoryLabel: "通讯聚合",
    channel: "english",
  },
  {
    id: "bens-bites",
    name: "Ben's Bites",
    url: "https://www.bensbites.com/",
    rssUrl: "https://www.bensbites.com/feed",
    category: "newsletters",
    categoryLabel: "通讯聚合",
    channel: "english",
  },
  {
    id: "rundown-ai",
    name: "The Rundown AI",
    url: "https://www.therundown.ai/",
    category: "newsletters",
    categoryLabel: "通讯聚合",
    channel: "english",
  },
  {
    id: "import-ai",
    name: "Import AI",
    url: "https://importai.substack.com/",
    rssUrl: "https://importai.substack.com/feed",
    category: "newsletters",
    categoryLabel: "通讯聚合",
    channel: "english",
  },

  // 中文区
  {
    id: "betteropc",
    name: "BetterOPC",
    url: "https://betteropc.com",
    rssUrl: "https://betteropc.com/rss.xml",
    category: "chinese",
    categoryLabel: "中文区",
    channel: "chinese",
    note: "中文一手资讯",
  },
];

export function getRssSources(): CuratedSource[] {
  return CURATED_SOURCES.filter((s) => Boolean(s.rssUrl));
}

export function getSourcesByCategory(
  category: SourceCategory | "all"
): CuratedSource[] {
  if (category === "all") return CURATED_SOURCES;
  return CURATED_SOURCES.filter((s) => s.category === category);
}

export function getSourcesByChannel(channel: TrendChannel): CuratedSource[] {
  if (channel === "all") return CURATED_SOURCES;
  return CURATED_SOURCES.filter((s) => s.channel === channel);
}
