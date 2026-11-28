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

  return blocks.join("\n");
}

export function runPublishChecks(project: ArticleProject): PublishCheckReport {
  const body = formatXPostBody(project);
  const violations = checkVoiceViolations(body);

  const hasMiddleDot = violations.some((v) => v.rule === "禁用间隔号");
  const hasAiSlop = violations.some((v) => v.rule === "禁止铺垫表态");
  const hasBadEnding = violations.some((v) => v.rule === "结尾收束规范");
  const hasLinkInBody = /https?:\/\/\S+/i.test(body);
  const hasFirstReplyLinks = (project.firstReplyLinks ?? []).length > 0;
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
      label: "出处链接放首评 不塞正文",
      passed: !hasLinkInBody,
      severity: "warn",
      detail: hasLinkInBody
        ? "正文里包含 http 链接，建议移到首评链接区"
        : hasFirstReplyLinks
        ? `通过 已整理 ${project.firstReplyLinks.length} 条首评链接`
        : "正文无外链（如引用了数据请补充首评出处）",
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
