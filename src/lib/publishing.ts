import { checkVoiceViolations } from "@/lib/styleRules";
import type { ArticleProject } from "@/types/workflow";

export interface PublishCheckItem {
  id: string;
  label: string;
  passed: boolean;
  severity: "error" | "warn";
  detail: string;
}

export interface PublishCheckReport {
  passedCount: number;
  totalCount: number;
  ready: boolean;
  items: PublishCheckItem[];
}

const CN_NUMS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

export function formatFigureMarker(figNumber: number): string {
  const label =
    figNumber >= 1 && figNumber <= 10 ? CN_NUMS[figNumber] : String(figNumber);
  return `（图${label}）`;
}

export function formatFigureFileStem(figNumber: number): string {
  const num = String(figNumber).padStart(2, "0");
  const label =
    figNumber >= 1 && figNumber <= 10 ? CN_NUMS[figNumber] : String(figNumber);
  return `${num}-图${label}`;
}

/**
 * Builds a clean, human-friendly Chinese folder name under exports/
 * e.g. "2026-11-28_1245_谷歌质谱AI解析分子结构"
 */
export function buildChineseExportDirName(
  title: string,
  now: Date = new Date()
): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const cleaned = (title || "未命名文章")
    .replace(/[\\/:*?"<>|·\r\n]+/g, " ")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 26);
  return `${yyyy}-${mm}-${dd}_${hh}${min}_${cleaned || "未命名文章"}`;
}

export function parseDataUrlImage(
  dataUrl: string
): { base64: string; ext: "png" | "jpg" | "webp" } | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) return null;
  const rawType = match[1].toLowerCase();
  const ext: "png" | "jpg" | "webp" =
    rawType === "jpeg" || rawType === "jpg"
      ? "jpg"
      : rawType === "webp"
      ? "webp"
      : "png";
  return { base64: match[2], ext };
}

const AUTHORITATIVE_DOMAINS = [
  "deepmind.google",
  "openai.com",
  "anthropic.com",
  "blog.google",
  "arxiv.org",
  "github.com",
  "huggingface.co",
  "apple.com",
  "nvidia.com",
  "x.ai",
  "meta.com",
];

/**
 * Selects at most `maxCount` (default 3) key reference links directly relevant
 * to the current topic, filtering out noisy Google News redirect URLs and
 * unrelated feed links.
 */
export function selectKeySourceLinks(
  links: string[],
  topicKeyword: string,
  primaryUrl?: string,
  maxCount = 3
): string[] {
  const cleanedPrimary = primaryUrl?.trim();
  const seen = new Set<string>();
  const validLinks: string[] = [];

  const pushIfValid = (raw?: string) => {
    const u = raw?.trim();
    if (!u || seen.has(u)) return;
    try {
      const parsed = new URL(u);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return;
      if (parsed.hostname.includes("news.google.com")) return;
      seen.add(u);
      validLinks.push(u);
    } catch {
      // ignore invalid URLs
    }
  };

  pushIfValid(cleanedPrimary);
  for (const l of links) pushIfValid(l);

  const keywords = topicKeyword
    .toLowerCase()
    .split(/[\s,，。！？:：/()（）\-]+/)
    .filter((w) => w.length >= 3);

  const scored = validLinks.map((url, idx) => {
    const lower = url.toLowerCase();
    let score = 0;
    if (cleanedPrimary && url === cleanedPrimary) score += 100;
    for (const kw of keywords) {
      if (lower.includes(kw)) score += 15;
    }
    if (AUTHORITATIVE_DOMAINS.some((d) => lower.includes(d))) score += 6;
    return { url, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);

  // If we have topic keywords, drop clearly unrelated non-primary links when we already have relevant ones
  const relevant = scored.filter((s) => s.score >= 15);
  const chosen = relevant.length > 0 ? relevant : scored;
  return chosen.slice(0, maxCount).map((s) => s.url);
}

export function formatXPostBody(project: ArticleProject): string {
  const parts: string[] = [];
  if (project.activeTitle.trim()) {
    parts.push(project.activeTitle.trim());
  }
  if (project.intro.trim()) {
    parts.push(project.intro.trim());
  }
  let figCounter = 0;
  for (const sec of project.sections) {
    const lines = [sec.heading.trim(), sec.content.trim()].filter(Boolean);
    if (sec.imageDataUrl) {
      figCounter += 1;
      lines.push(formatFigureMarker(figCounter));
    }
    const block = lines.join("\n");
    if (block) parts.push(block);
  }
  if (project.cta.trim()) {
    parts.push(project.cta.trim());
  }
  const keyLinks = (project.firstReplyLinks ?? []).filter(Boolean).slice(0, 3);
  if (keyLinks.length > 0) {
    parts.push(`参考出处\n${keyLinks.join("\n")}`);
  }
  return parts.join("\n\n").trim();
}

export function formatXArticleBodyOnly(project: ArticleProject): string {
  const parts: string[] = [];
  if (project.intro.trim()) {
    parts.push(project.intro.trim());
  }
  let figCounter = 0;
  for (const sec of project.sections) {
    if (sec.heading.trim()) {
      parts.push(sec.heading.trim());
    }
    if (sec.content.trim()) {
      parts.push(sec.content.trim());
    }
    if (sec.imageDataUrl) {
      figCounter += 1;
      parts.push(formatFigureMarker(figCounter));
    }
  }
  if (project.cta.trim()) {
    parts.push(project.cta.trim());
  }
  const keyLinks = (project.firstReplyLinks ?? []).filter(Boolean).slice(0, 3);
  if (keyLinks.length > 0) {
    parts.push(`参考出处\n${keyLinks.join("\n")}`);
  }
  return parts.join("\n\n").trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatXArticleHtml(project: ArticleProject): string {
  const blocks: string[] = [];

  const pushParagraphs = (raw: string) => {
    for (const para of raw.split(/\n+/)) {
      const clean = para.trim();
      if (clean) {
        blocks.push(`<p>${escapeHtml(clean)}</p>`);
      }
    }
  };

  if (project.intro.trim()) {
    pushParagraphs(project.intro);
  }

  let figCounter = 0;
  for (const sec of project.sections) {
    if (sec.heading.trim()) {
      blocks.push(`<h2>${escapeHtml(sec.heading.trim())}</h2>`);
    }
    if (sec.content.trim()) {
      pushParagraphs(sec.content);
    }
    if (sec.imageDataUrl) {
      figCounter += 1;
      blocks.push(`<p>${escapeHtml(formatFigureMarker(figCounter))}</p>`);
    }
  }

  if (project.cta.trim()) {
    pushParagraphs(project.cta);
  }

  const keyLinks = (project.firstReplyLinks ?? []).filter(Boolean).slice(0, 3);
  if (keyLinks.length > 0) {
    blocks.push(`<h2>参考出处</h2>`);
    for (const link of keyLinks) {
      const safe = escapeHtml(link);
      blocks.push(`<p><a href="${safe}">${safe}</a></p>`);
    }
  }

  return blocks.join("\n");
}

export function runPublishChecks(project: ArticleProject): PublishCheckReport {
  const body = formatXPostBody(project);
  const violations = checkVoiceViolations(body);

  const hasMiddleDot = violations.some((v) => v.rule === "禁用间隔号");
  const hasAiSlop = violations.some((v) => v.rule === "禁止铺垫表态");
  const hasBadEnding = violations.some((v) => v.rule === "结尾收束规范");
  const keyLinksCount = (project.firstReplyLinks ?? []).filter(Boolean).length;
  const linksWithinCap = keyLinksCount <= 3;
  const hasAnyContent = body.length >= 40;
  const hasScreenshotHint = project.sections.some(
    (s) => Boolean(s.imageDataUrl) || Boolean(s.imageCaption?.trim())
  );

  const items: PublishCheckItem[] = [
    {
      id: "no-middle-dot",
      label: "禁用间隔号「·」",
      passed: !hasMiddleDot,
      severity: "error",
      detail: hasMiddleDot
        ? "检测到间隔号「·」，请替换为空格"
        : "通过 正文未出现间隔号",
    },
    {
      id: "no-ai-slop",
      label: "无 AI 腔与铺垫表态",
      passed: !hasAiSlop,
      severity: "error",
      detail: hasAiSlop
        ? "检测到「先说人话」「不得不说」等套话，请删除"
        : "通过 开场干练直接",
    },
    {
      id: "conclusion-ending",
      label: "结论收束（无互动式结尾）",
      passed: !hasBadEnding,
      severity: "error",
      detail: hasBadEnding
        ? "结尾出现「评论区聊聊」「你怎么看」或「我打算」，请改为冷静结论"
        : "通过 结尾收束克制",
    },
    {
      id: "links-in-first-reply",
      label: "关键参考链接精简（最多 3 条附正文末尾）",
      passed: linksWithinCap,
      severity: "warn",
      detail: !linksWithinCap
        ? `当前有 ${keyLinksCount} 条链接，建议只留最关键的 3 条放正文末尾`
        : keyLinksCount > 0
        ? `通过 已精选 ${keyLinksCount} 条关键出处附在正文末尾`
        : "暂未添加参考出处链接（可选）",
    },
    {
      id: "body-completeness",
      label: "正文内容完整与段间空行",
      passed: hasAnyContent,
      severity: "error",
      detail: hasAnyContent
        ? `通过 当前正文约 ${body.length} 字`
        : "正文内容过短，请先生成或补充核心段落",
    },
    {
      id: "screenshot-evidence",
      label: "真实截图配图核查",
      passed: hasScreenshotHint,
      severity: "warn",
      detail: hasScreenshotHint
        ? "已标注真实截图位置（提醒：不用文字卡充数）"
        : "暂未添加截图说明（截不到真实图可直接只给首评链接）",
    },
  ];

  const passedCount = items.filter((i) => i.passed).length;
  const ready = items
    .filter((i) => i.severity === "error")
    .every((i) => i.passed);

  return {
    passedCount,
    totalCount: items.length,
    ready,
    items,
  };
}
