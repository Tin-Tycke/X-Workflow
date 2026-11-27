export type ContentMode =
  | "rewrite"
  | "tool-review"
  | "industry-news"
  | "agent-review";

export type WorkflowStep = 1 | 2 | 3 | 4;

export type TopicStage = "search" | "angle" | "format" | "research";

export type AIProviderId = "google" | "chatgpt" | "muse" | "grok";

export type AICollabMode = "api" | "web";

export type ProviderProtocol = "gemini" | "openai-compatible";

export interface ProviderConfig {
  id: AIProviderId;
  name: string;
  shortName: string;
  description: string;
  protocol: ProviderProtocol;
  apiKey: string;
  baseUrl: string;
  model: string;
  suggestedModels: string[];
  webUrl: string;
  enabled: boolean;
}

export interface AuthorProfile {
  handle: string;
  displayName: string;
  persona: string;
  styleReference: string;
  voiceRules: string;
  defaultLanguage: "zh-CN" | "en";
}

export interface HotTopic {
  id: string;
  title: string;
  summary: string;
  tag: string;
  source: string;
  category?: "flash-media" | "official-labs" | "leaderboards" | "newsletters" | "chinese";
  url?: string;
  heat?: string;
}

export interface AngleOption {
  id: string;
  title: string;
  description: string;
}

export interface IntelItem {
  id: string;
  source:
    | "新闻资讯"
    | "Hacker News"
    | "GitHub"
    | "Reddit"
    | "背景百科"
    | "网页剪藏"
    | "AI 整理";
  title: string;
  snippet: string;
  url?: string;
  meta?: string;
  selected: boolean;
}

export interface TopicCandidate {
  id: string;
  title: string;
  angle: string;
  keyPoints: string[];
}

export interface ArticleSection {
  id: string;
  heading: string;
  content: string;
  imageCaption?: string;
  imageDataUrl?: string;
  redBoxCount?: number;
}

export type CoverTheme =
  | "obsidian"
  | "cyber-blue"
  | "minimal-light"
  | "sunset-grid";

export interface CoverConfig {
  title: string;
  subtitle: string;
  badge: string;
  theme: CoverTheme;
  dataUrl?: string;
}

export interface ArticleProject {
  id: string;
  mode: ContentMode;
  topicStage: TopicStage;
  searchQuery: string;
  hotTopics: HotTopic[];
  selectedHotTopic: HotTopic | null;
  angleOptions: AngleOption[];
  selectedAngle: string;
  intelItems: IntelItem[];
  topicKeyword: string;
  referenceInput: string;
  angleInput: string;
  topicCandidates: TopicCandidate[];
  selectedTopicId: string | null;
  titleCandidates: string[];
  activeTitle: string;
  intro: string;
  sections: ArticleSection[];
  cta: string;
  firstReplyLinks: string[];
  cover: CoverConfig;
  updatedAt: string;
}
