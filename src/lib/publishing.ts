import {
  extractTopicKeywords,
  isSourceRelevantToTopic,
} from "@/lib/imageExtract";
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

export function formatFigureMarker(
  figNumber: number,
  isEnglish = false
): string {
  if (isEnglish) {
    return `(Figure ${figNumber})`;
  }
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
 * Single source of truth for article character count across the entire app
 * (Step 2 editor, Step 4 pre-flight checks, and Drafts modal).
 * Counts non-whitespace characters of title, intro, sections, and CTA only.
 */
export function countArticleChars(project: ArticleProject): number {
  const combined = [
    project.activeTitle || "",
    project.intro || "",
    ...project.sections.map((s) => `${s.heading || ""}${s.content || ""}`),
    project.cta || "",
  ].join("");
  return combined.replace(/\s+/g, "").length;
}

export function countEnglishWords(project: ArticleProject): number {
  const combined = [
    project.activeTitle || "",
    project.intro || "",
    ...project.sections.map((s) => `${s.heading || ""} ${s.content || ""}`),
    project.cta || "",
  ].join(" ");
  return (combined.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length;
}

/**
 * Selects at most `maxCount` (default 3) key reference links directly relevant
 * to the current topic, filtering out noisy Google News redirect URLs and
 * unrelated feed links. Never backfills unrelated links when none match.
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

  const keywords = extractTopicKeywords(topicKeyword);

  const scored = validLinks
    .filter((url) =>
      isSourceRelevantToTopic({
        url,
        topicContext: topicKeyword,
        primaryUrl: cleanedPrimary,
      })
    )
    .map((url, idx) => {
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
  return scored.slice(0, maxCount).map((s) => s.url);
}

export function formatXPostBody(project: ArticleProject): string {
  const isEnglish = project.targetAudience === "en";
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
      lines.push(formatFigureMarker(figCounter, isEnglish));
    }
    const block = lines.join("\n");
    if (block) parts.push(block);
  }
  if (project.cta.trim()) {
    parts.push(project.cta.trim());
  }
  const keyLinks = (project.firstReplyLinks ?? []).filter(Boolean).slice(0, 3);
  if (keyLinks.length > 0) {
    parts.push(`${isEnglish ? "References" : "参考出处"}\n${keyLinks.join("\n")}`);
  }
  return parts.join("\n\n").trim();
}

export function formatXArticleBodyOnly(project: ArticleProject): string {
  const isEnglish = project.targetAudience === "en";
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
      parts.push(formatFigureMarker(figCounter, isEnglish));
    }
  }
  if (project.cta.trim()) {
    parts.push(project.cta.trim());
  }
  const keyLinks = (project.firstReplyLinks ?? []).filter(Boolean).slice(0, 3);
  if (keyLinks.length > 0) {
    parts.push(`${isEnglish ? "References" : "参考出处"}\n${keyLinks.join("\n")}`);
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
  const isEnglish = project.targetAudience === "en";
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
      blocks.push(`<p>${escapeHtml(formatFigureMarker(figCounter, isEnglish))}</p>`);
    }
  }

  if (project.cta.trim()) {
    pushParagraphs(project.cta);
  }

  const keyLinks = (project.firstReplyLinks ?? []).filter(Boolean).slice(0, 3);
  if (keyLinks.length > 0) {
    blocks.push(`<h2>${isEnglish ? "References" : "参考出处"}</h2>`);
    for (const link of keyLinks) {
      const safe = escapeHtml(link);
      blocks.push(`<p><a href="${safe}">${safe}</a></p>`);
    }
  }

  return blocks.join("\n");
}

export function isCaptionComplete(caption?: string): {
  ok: boolean;
  reason?: string;
} {
  const text = (caption ?? "").trim();
  if (!text) return { ok: false, reason: "缺少图注" };
  if (/(\.\.\.|…)$/.test(text)) {
    return { ok: false, reason: "图注以省略号截断" };
  }
  const openCn = (text.match(/（/g) ?? []).length;
  const closeCn = (text.match(/）/g) ?? []).length;
  const openEn = (text.match(/\(/g) ?? []).length;
  const closeEn = (text.match(/\)/g) ?? []).length;
  if (openCn > closeCn || openEn > closeEn) {
    return { ok: false, reason: "图注括号未闭合（被截断）" };
  }
  // Detect mid-word English truncation such as "... Character.AI f"
  if (/\s[a-zA-Z]$/.test(text) && !/\s[aAI]$/.test(text)) {
    return { ok: false, reason: "图注截断在半个英文词" };
  }
  return { ok: true };
}

export function runPublishChecks(project: ArticleProject): PublishCheckReport {
  const body = formatXPostBody(project);
  const isEnglish = project.targetAudience === "en";
  const charCount = countArticleChars(project);
  const wordCount = countEnglishWords(project);
  const violations = checkVoiceViolations(body);

  const hasMiddleDot = violations.some((v) => v.rule === "禁用间隔号");
  const hasAiSlop = violations.some((v) => v.rule === "禁止铺垫表态");
  const hasBadEnding = violations.some((v) => v.rule === "结尾收束规范");
  const hasNonEmptySection = project.sections.some((s) => s.content.trim().length > 0);
  const hasAnyContent =
    hasNonEmptySection && (isEnglish ? wordCount >= 30 : charCount >= 40);

  const topicContext = [
    project.selectedHotTopic?.title || "",
    project.selectedHotTopic?.zhSummary || "",
    project.topicKeyword || "",
    project.activeTitle || "",
  ]
    .filter(Boolean)
    .join(" ");
  const primaryUrl = project.selectedHotTopic?.url?.trim();

  // Real Check 1: Every attached image must have a complete, untruncated caption
  const badCaptionSections: string[] = [];
  // Real Check 2: Every auto-fetched image must be relevant to its section or the article topic
  const irrelevantImageSections: string[] = [];

  project.sections.forEach((sec, idx) => {
    if (!sec.imageDataUrl) return;
    const secLabel = `第 ${idx + 1} 节`;
    const capCheck = isCaptionComplete(sec.imageCaption);
    if (!capCheck.ok) {
      badCaptionSections.push(`${secLabel}（${capCheck.reason}）`);
    }

    if (!sec.imageIsManual) {
      const captionText = sec.imageCaption || "";
      const hasSourceMeta =
        Boolean(sec.imageSourceUrl) ||
        Boolean(sec.imageSourceTitle) ||
        captionText.includes("原文配图");

      if (hasSourceMeta) {
        const isPrimary =
          Boolean(primaryUrl) && sec.imageSourceUrl?.trim() === primaryUrl;
        if (!isPrimary) {
          const secAndTopicContext = `${sec.heading} ${sec.content} ${topicContext}`;
          const imgMetaText = `${sec.imageSourceUrl || ""} ${
            sec.imageSourceTitle || ""
          } ${captionText}`.toLowerCase();
          const kws = extractTopicKeywords(secAndTopicContext);
          const hasOverlap =
            kws.length === 0 || kws.some((kw) => imgMetaText.includes(kw));
          if (!hasOverlap) {
            irrelevantImageSections.push(
              `${secLabel}（${sec.imageSourceTitle || captionText.slice(0, 28)}）`
            );
          }
        }
      }
    }
  });

  // Real Check 3: Every source link must be directly relevant to the article topic (and <= 3)
  const rawLinks = (project.firstReplyLinks ?? []).filter(Boolean);
  const irrelevantLinks = rawLinks.filter(
    (link) =>
      !isSourceRelevantToTopic({
        url: link,
        topicContext,
        primaryUrl,
      })
  );
  const linksTooMany = rawLinks.length > 3;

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
      id: "body-completeness",
      label: isEnglish ? "英文正文完整与段间空行" : "正文内容完整与段间空行",
      passed: hasAnyContent,
      severity: "error",
      detail: !hasNonEmptySection
        ? "正文小节内容为空，请先生成或补充核心段落"
        : hasAnyContent
        ? isEnglish
          ? wordCount >= 3000
            ? `通过 当前英文正文约 ${wordCount} 词（已达 3000+ 深度标准）`
            : `通过 当前英文正文约 ${wordCount} 词（建议扩充至 3000 词以上，着重补充方法拆解）`
          : charCount >= 3000
          ? `通过 当前正文约 ${charCount} 字（已达 3000+ 深度标准）`
          : `通过 当前正文约 ${charCount} 字（建议扩充至 3000 字以上，着重补充方法拆解）`
        : "正文内容过短，请先生成或补充核心段落",
    },
    {
      id: "image-caption-complete",
      label: "每张配图图注完整（不截断）",
      passed: badCaptionSections.length === 0,
      severity: "error",
      detail:
        badCaptionSections.length === 0
          ? "通过 已配图的图注均完整"
          : `拦截：${badCaptionSections.join("、")}`,
    },
    {
      id: "image-section-relevance",
      label: "配图与本节/主题直接相关",
      passed: irrelevantImageSections.length === 0,
      severity: "error",
      detail:
        irrelevantImageSections.length === 0
          ? "通过 未发现跨文章错配图"
          : `拦截：疑似无关文章配图 → ${irrelevantImageSections.join("、")}`,
    },
    {
      id: "links-in-first-reply",
      label: "文末来源链接全部与主题相关（≤3条）",
      passed: irrelevantLinks.length === 0 && !linksTooMany,
      severity: "error",
      detail:
        irrelevantLinks.length > 0
          ? `拦截：混入无关来源链接（${irrelevantLinks.slice(0, 2).join("，")}），请移除`
          : linksTooMany
          ? `拦截：当前有 ${rawLinks.length} 条链接，请精简至最多 3 条核心来源`
          : rawLinks.length > 0
          ? `通过 已核验 ${rawLinks.length} 条主题相关来源`
          : "通过 未挂无关外链",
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
