"use client";

import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  Download,
  Loader2,
  Move,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  getLayoutPreset,
  LAYOUT_PRESETS,
  parseCoverPills,
  RING_DOT_COLORS,
  splitTwoToneTitle,
  TIER_PILL_COLORS,
} from "@/lib/coverLayouts";
import { computeCanvasSnap } from "@/lib/coverSnap";
import { validateProviderConfig } from "@/lib/providers";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { CoverFont, CoverLayout, CoverTheme } from "@/types/workflow";

interface StepVisualProps {
  onOpenSettings: () => void;
}

type DragTarget = "logo" | "title" | "subtitle" | "badge";

interface HitBox {
  target: DragTarget;
  x: number;
  y: number;
  w: number;
  h: number;
}

const COVER_THEMES: Array<{
  id: CoverTheme;
  name: string;
  bgFrom: string;
  bgTo: string;
  text: string;
  subText: string;
  accent: string;
}> = [
  {
    id: "pure-white",
    name: "纯白珊瑚红",
    bgFrom: "#ffffff",
    bgTo: "#ffffff",
    text: "#18181b",
    subText: "#71717a",
    accent: "#E04F3E",
  },
  {
    id: "midnight-glow",
    name: "午夜蓝紫光",
    bgFrom: "#0A0E1A",
    bgTo: "#05070D",
    text: "#ffffff",
    subText: "#94a3b8",
    accent: "#818cf8",
  },
  {
    id: "minimal-light",
    name: "极简浅白",
    bgFrom: "#ffffff",
    bgTo: "#eef2ff",
    text: "#18181b",
    subText: "#52525b",
    accent: "#4f46e5",
  },
  {
    id: "obsidian",
    name: "极客黑曜",
    bgFrom: "#111215",
    bgTo: "#18181b",
    text: "#ffffff",
    subText: "#a1a1aa",
    accent: "#f59e0b",
  },
  {
    id: "cyber-blue",
    name: "科技蓝紫",
    bgFrom: "#0f172a",
    bgTo: "#1e3a8a",
    text: "#ffffff",
    subText: "#cbd5e1",
    accent: "#38bdf8",
  },
  {
    id: "sunset-grid",
    name: "暮光暖调",
    bgFrom: "#18181b",
    bgTo: "#7c2d12",
    text: "#ffffff",
    subText: "#fed7aa",
    accent: "#fb923c",
  },
];

const COVER_LAYOUTS = LAYOUT_PRESETS;

const COVER_FONTS: Array<{ id: CoverFont; name: string; cssFamily: string }> = [
  {
    id: "sans",
    name: "现代无衬线",
    cssFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
  },
  {
    id: "serif",
    name: "杂志衬线体",
    cssFamily: '"Songti SC", "Noto Serif SC", Georgia, serif',
  },
  {
    id: "mono",
    name: "极客等宽体",
    cssFamily: '"SF Mono", Menlo, Consolas, monospace',
  },
  {
    id: "impact",
    name: "粗黑冲击体",
    cssFamily: '"PingFang SC", "Hiragino Sans GB", Impact, sans-serif',
  },
];

const QUICK_BRANDS = [
  { name: "OpenAI", domain: "openai.com" },
  { name: "Anthropic", domain: "anthropic.com" },
  { name: "Nvidia", domain: "nvidia.com" },
  { name: "Google", domain: "google.com" },
  { name: "Apple", domain: "apple.com" },
  { name: "xAI", domain: "x.ai" },
  { name: "Cursor", domain: "cursor.com" },
  { name: "GitHub", domain: "github.com" },
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = "";
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function getDefaultCoords(layout: CoverLayout) {
  const preset = getLayoutPreset(layout);
  return {
    badgeX: preset.badgeX,
    badgeY: preset.badgeY,
    titleX: preset.titleX,
    titleY: preset.titleY,
    subtitleX: preset.subtitleX,
    subtitleY: preset.subtitleY,
  };
}

export function StepVisual({ onOpenSettings }: StepVisualProps) {
  const { project, updateCover } = useWorkflowStore();
  const { author, collabMode, activeProvider, providers } = useSettingsStore();
  const currentProvider = providers[activeProvider];
  const isApiReady =
    collabMode === "api" && validateProviderConfig(currentProvider).valid;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const hitBoxesRef = useRef<HitBox[]>([]);
  const dragRef = useRef<{
    target: DragTarget;
    dx: number;
    dy: number;
  } | null>(null);

  const [savedNotice, setSavedNotice] = useState(false);
  const [styleHint, setStyleHint] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [loadingLogo, setLoadingLogo] = useState(false);
  const [generatingCover, setGeneratingCover] = useState(false);
  const [randomizingCopy, setRandomizingCopy] = useState(false);
  const [activeDrag, setActiveDrag] = useState<DragTarget | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    x: number | null;
    y: number | null;
  }>({ x: null, y: null });
  const [selectedTarget, setSelectedTarget] = useState<DragTarget>("title");
  const [hoverTarget, setHoverTarget] = useState<DragTarget | null>(null);
  const [coverNotice, setCoverNotice] = useState<string | null>(null);
  const [copiedArtPrompt, setCopiedArtPrompt] = useState(false);
  const [imgVersion, setImgVersion] = useState(0);

  const theme =
    COVER_THEMES.find((t) => t.id === project.cover.theme) ?? COVER_THEMES[0];
  const layout = project.cover.layout ?? "left-editorial";
  const fontMeta =
    COVER_FONTS.find((f) => f.id === (project.cover.font ?? "sans")) ??
    COVER_FONTS[0];

  const layoutPreset = getLayoutPreset(layout);
  const defaults = getDefaultCoords(layout);
  const displayTitle = project.cover.title;
  const displaySubtitle = project.cover.subtitle;
  const displayBadge = project.cover.badge;
  const displayPills = parseCoverPills(project.cover.pills, layout);
  const aiBgDataUrl = project.cover.aiBgDataUrl;
  const brandLogoDataUrl = project.cover.brandLogoDataUrl;

  const logoSize = project.cover.brandLogoSize ?? layoutPreset.logoSize;
  const logoX = project.cover.brandLogoX ?? layoutPreset.logoX;
  const logoY = project.cover.brandLogoY ?? layoutPreset.logoY;

  const titleSize = project.cover.titleSize ?? layoutPreset.titleSize;
  const subtitleSize = project.cover.subtitleSize ?? 28;
  const badgeSize = project.cover.badgeSize ?? 22;

  const titleX = project.cover.titleX ?? defaults.titleX;
  const titleY = project.cover.titleY ?? defaults.titleY;
  const subtitleX = project.cover.subtitleX ?? defaults.subtitleX;
  const subtitleY = project.cover.subtitleY ?? defaults.subtitleY;
  const badgeX = project.cover.badgeX ?? defaults.badgeX;
  const badgeY = project.cover.badgeY ?? defaults.badgeY;

  const hideTitle = Boolean(project.cover.hideTitle);
  const hideSubtitle = Boolean(project.cover.hideSubtitle);
  const hideBadge = Boolean(project.cover.hideBadge);
  const hideHandle = Boolean(project.cover.hideHandle);
  const hideText = Boolean(project.cover.hideText);

  useEffect(() => {
    if (!aiBgDataUrl) {
      bgImgRef.current = null;
      setImgVersion((v) => v + 1);
      return;
    }
    const img = new Image();
    img.onload = () => {
      bgImgRef.current = img;
      setImgVersion((v) => v + 1);
    };
    img.src = aiBgDataUrl;
  }, [aiBgDataUrl]);

  useEffect(() => {
    if (!brandLogoDataUrl) {
      logoImgRef.current = null;
      setImgVersion((v) => v + 1);
      return;
    }
    const img = new Image();
    img.onload = () => {
      logoImgRef.current = img;
      setImgVersion((v) => v + 1);
    };
    img.src = brandLogoDataUrl;
  }, [brandLogoDataUrl]);

  const drawCover = (includeGuides: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1500;
    const H = 600;
    canvas.width = W;
    canvas.height = H;
    const boxes: HitBox[] = [];

    const bgImg = bgImgRef.current;
    const hasPhotoBg = Boolean(bgImg);

    if (bgImg) {
      const targetRatio = W / H;
      const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      let sx = 0;
      let sy = 0;
      let sw = bgImg.naturalWidth;
      let sh = bgImg.naturalHeight;
      if (imgRatio > targetRatio) {
        sw = bgImg.naturalHeight * targetRatio;
        sx = (bgImg.naturalWidth - sw) / 2;
      } else {
        sh = bgImg.naturalWidth / targetRatio;
        sy = (bgImg.naturalHeight - sh) / 2;
      }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, theme.bgFrom);
      grad.addColorStop(1, theme.bgTo);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    if (!hideText) {
      const textColor = hasPhotoBg ? "#ffffff" : theme.text;
      const subColor = hasPhotoBg ? "#e4e4e7" : theme.subText;

      if (hasPhotoBg) {
        const scrim = ctx.createLinearGradient(0, 0, W, H);
        scrim.addColorStop(0, "rgba(9,9,11,0.72)");
        scrim.addColorStop(0.6, "rgba(9,9,11,0.45)");
        scrim.addColorStop(1, "rgba(9,9,11,0.28)");
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, W, H);
      }

      // Layout-specific graphic backdrops & visual anchors
      if (layout === "left-editorial") {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(80, 96, 8, 408);
      } else if (layout === "split-card" && !hasPhotoBg) {
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.1;
        ctx.fillRect(W - 440, 0, 440, H);
        ctx.globalAlpha = 1;
      } else if (layout === "minimal-quote") {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(100, 120, 72, 6);
      } else if (layout === "dark-app-split") {
        // Subtle radial glow behind left app icon tile
        const glow = ctx.createRadialGradient(295, 290, 20, 295, 290, 260);
        glow.addColorStop(0, "rgba(129, 140, 248, 0.28)");
        glow.addColorStop(1, "rgba(129, 140, 248, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 620, H);

        // If no brand logo uploaded, render a clean iOS-style geometric icon card on the left
        if (!logoImgRef.current) {
          ctx.save();
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "rgba(0,0,0,0.35)";
          ctx.shadowBlur = 36;
          ctx.beginPath();
          ctx.roundRect(175, 175, 230, 230, 52);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.strokeStyle = "#6366f1";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.roundRect(228, 228, 124, 124, 28);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(262, 290);
          ctx.lineTo(286, 314);
          ctx.lineTo(324, 266);
          ctx.stroke();
          ctx.restore();
        }
      } else if (layout === "light-logo-split") {
        // Right-side clean rounded visual stage
        ctx.save();
        ctx.fillStyle = hasPhotoBg ? "rgba(255,255,255,0.12)" : "#f4f4f5";
        ctx.beginPath();
        ctx.roundRect(960, 84, 440, 432, 36);
        ctx.fill();

        if (!logoImgRef.current) {
          // Draw a minimal 4-point Gemini/sparkle star badge
          const cx = 1180;
          const cy = 300;
          const r = 105;
          const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
          grad.addColorStop(0, "#4f46e5");
          grad.addColorStop(0.5, "#ec4899");
          grad.addColorStop(1, "#f59e0b");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.quadraticCurveTo(cx, cy, cx + r, cy);
          ctx.quadraticCurveTo(cx, cy, cx, cy + r);
          ctx.quadraticCurveTo(cx, cy, cx - r, cy);
          ctx.quadraticCurveTo(cx, cy, cx, cy - r);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (layout === "dark-rings") {
        // 4 concentric glowing rings on the right (inspired by @Tynric_carter's prompt architecture cover)
        const cx = 1175;
        const cy = 300;
        const radii = [205, 152, 102, 54];
        radii.forEach((r, idx) => {
          const color = RING_DOT_COLORS[idx % RING_DOT_COLORS.length];
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = idx === 0 ? 4 : 3.5;
          ctx.shadowColor = color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
        // Warm amber rule under headline area
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(titleX, titleY + 34, 128, 5);
      } else if (layout === "editorial-grid") {
        // Subtle dot matrix backdrop
        if (!hasPhotoBg) {
          ctx.fillStyle = "rgba(24,24,27,0.08)";
          for (let gx = 40; gx < W; gx += 32) {
            for (let gy = 40; gy < H; gy += 32) {
              ctx.beginPath();
              ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        // Minimalist high-contrast bar chart visual on the right
        const bars = [
          { h: 250, fill: "#18181b" },
          { h: 175, fill: "#e4e4e7" },
          { h: 310, fill: theme.accent },
          { h: 135, fill: "#cbd5e1" },
        ];
        const baseY = 475;
        const startX = 1020;
        bars.forEach((b, i) => {
          ctx.fillStyle = b.fill;
          ctx.beginPath();
          ctx.roundRect(startX + i * 92, baseY - b.h, 64, b.h, [12, 12, 4, 4]);
          ctx.fill();
        });
        ctx.fillStyle = hasPhotoBg ? "rgba(255,255,255,0.3)" : "#d4d4d8";
        ctx.fillRect(startX - 18, baseY, 396, 3);
      }

      const align = layoutPreset.align;

      // 1. Badge (draggable & resizable & deletable)
      if (!hideBadge && displayBadge.trim()) {
        ctx.fillStyle = subColor;
        ctx.font = `600 ${badgeSize}px ${fontMeta.cssFamily}`;
        ctx.textAlign = align;
        const badgeText =
          align === "center" && !hideHandle
            ? `${displayBadge}   ${author.handle}`
            : displayBadge;
        ctx.fillText(badgeText, badgeX, badgeY);
        const badgeW = Math.max(80, ctx.measureText(badgeText).width);
        boxes.push({
          target: "badge",
          x: align === "center" ? badgeX - badgeW / 2 - 12 : badgeX - 12,
          y: badgeY - badgeSize - 6,
          w: badgeW + 24,
          h: badgeSize + 18,
        });
      }

      if (align !== "center" && !hideHandle && author.handle.trim()) {
        ctx.fillStyle = subColor;
        ctx.font = `600 ${badgeSize}px ${fontMeta.cssFamily}`;
        ctx.textAlign = "right";
        ctx.fillText(author.handle, W - 90, 96);
      }

      // 2. Main Title (draggable & resizable & deletable)
      if (!hideTitle && displayTitle.trim()) {
        const titleWeight = fontMeta.id === "impact" ? "900" : "800";
        ctx.font = `${titleWeight} ${titleSize}px ${fontMeta.cssFamily}`;
        ctx.textAlign = align;
        const maxWidth =
          layout === "dark-app-split"
            ? 840
            : layout === "light-logo-split" ||
              layout === "dark-rings" ||
              layout === "editorial-grid" ||
              layout === "split-card"
            ? 800
            : align === "center"
            ? 1220
            : 1140;

        const useTwoTone =
          layout === "tier-verdict" || layout === "outline-pills";
        const lines = useTwoTone
          ? splitTwoToneTitle(displayTitle).filter(Boolean)
          : wrapText(ctx, displayTitle, maxWidth);

        const lineHeight = Math.round(titleSize * 1.24);
        let maxLineW = 140;
        lines.forEach((line, i) => {
          ctx.fillStyle =
            useTwoTone && i === 1 && !hasPhotoBg ? theme.accent : textColor;
          ctx.fillText(line, titleX, titleY + i * lineHeight);
          maxLineW = Math.max(maxLineW, ctx.measureText(line).width);
        });
        const totalTitleH = lines.length * lineHeight;
        boxes.push({
          target: "title",
          x: align === "center" ? titleX - maxLineW / 2 - 16 : titleX - 16,
          y: titleY - titleSize,
          w: maxLineW + 32,
          h: totalTitleH + 20,
        });
      }

      // 3. Subtitle (draggable & resizable & deletable)
      if (!hideSubtitle && displaySubtitle.trim()) {
        ctx.fillStyle =
          layout === "dark-rings" && !hasPhotoBg ? "#f59e0b" : subColor;
        ctx.font = `500 ${subtitleSize}px ${fontMeta.cssFamily}`;
        ctx.textAlign = align;
        ctx.fillText(displaySubtitle, subtitleX, subtitleY);
        const subW = Math.max(100, ctx.measureText(displaySubtitle).width);
        boxes.push({
          target: "subtitle",
          x: align === "center" ? subtitleX - subW / 2 - 12 : subtitleX - 12,
          y: subtitleY - subtitleSize - 4,
          w: subW + 24,
          h: subtitleSize + 18,
        });
      }

      // 3b. Bottom Pills / Dot Tags for @Tynric_carter-inspired templates (padded above X's bottom-left "文章" pill)
      if (displayPills.length > 0) {
        if (layout === "tier-verdict" || layout === "outline-pills") {
          ctx.save();
          ctx.font = `700 24px ${fontMeta.cssFamily}`;
          const padX = 28;
          const pillH = 50;
          const gap = 16;
          const widths = displayPills.map(
            (p) => Math.max(96, Math.round(ctx.measureText(p).width) + padX * 2)
          );
          const totalW =
            widths.reduce((sum, w) => sum + w, 0) +
            gap * (displayPills.length - 1);
          let curX = Math.round((W - totalW) / 2);
          const pillY = 438;

          displayPills.forEach((pill, i) => {
            const pw = widths[i];
            ctx.beginPath();
            ctx.roundRect(curX, pillY, pw, pillH, 12);
            if (layout === "tier-verdict") {
              ctx.fillStyle = TIER_PILL_COLORS[i % TIER_PILL_COLORS.length];
              ctx.fill();
              ctx.fillStyle = "#ffffff";
            } else {
              ctx.fillStyle = hasPhotoBg ? "rgba(255,255,255,0.14)" : "#ffffff";
              ctx.fill();
              ctx.strokeStyle = hasPhotoBg ? "rgba(255,255,255,0.45)" : "#d4d4d8";
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.fillStyle = hasPhotoBg ? "#ffffff" : "#27272a";
            }
            ctx.textAlign = "center";
            ctx.fillText(pill, curX + pw / 2, pillY + 33);
            curX += pw + gap;
          });
          ctx.restore();
        } else if (layout === "dark-rings") {
          ctx.save();
          ctx.font = `600 24px ${fontMeta.cssFamily}`;
          ctx.textAlign = "left";
          let curX = titleX;
          const dotY = 420;
          displayPills.slice(0, 4).forEach((pill, i) => {
            const color = RING_DOT_COLORS[i % RING_DOT_COLORS.length];
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(curX + 8, dotY - 7, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#e4e4e7";
            ctx.fillText(pill, curX + 24, dotY);
            curX += Math.round(ctx.measureText(pill).width) + 56;
          });
          ctx.restore();
        } else if (
          layout === "dark-app-split" ||
          layout === "light-logo-split" ||
          layout === "editorial-grid"
        ) {
          ctx.save();
          ctx.font = `500 22px ${fontMeta.cssFamily}`;
          ctx.textAlign = "left";
          ctx.fillStyle = subColor;
          ctx.fillText(displayPills.join("   /   "), subtitleX, subtitleY + 56);
          ctx.restore();
        }
      }
    }

    // 4. Brand Logo (draggable)
    const logoImg = logoImgRef.current;
    if (logoImg) {
      const pad = Math.round(logoSize * 0.12);
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.shadowColor = "rgba(0,0,0,0.18)";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.roundRect(
        logoX - pad,
        logoY - pad,
        logoSize + pad * 2,
        logoSize + pad * 2,
        Math.round(logoSize * 0.18)
      );
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
      ctx.restore();
      boxes.push({
        target: "logo",
        x: logoX - pad,
        y: logoY - pad,
        w: logoSize + pad * 2,
        h: logoSize + pad * 2,
      });
    }

    hitBoxesRef.current = boxes;

    // Draw subtle selection guide & alignment snap guides while hovering/dragging (omitted on PNG export)
    const highlight = activeDrag || hoverTarget;
    if (includeGuides && highlight) {
      const box = boxes.find((b) => b.target === highlight);
      if (box) {
        ctx.save();
        ctx.strokeStyle = "#6366f1";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.restore();
      }
    }

    if (includeGuides && activeDrag && (snapGuides.x !== null || snapGuides.y !== null)) {
      ctx.save();
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      if (snapGuides.x !== null) {
        ctx.beginPath();
        ctx.moveTo(snapGuides.x, 0);
        ctx.lineTo(snapGuides.x, H);
        ctx.stroke();
      }
      if (snapGuides.y !== null) {
        ctx.beginPath();
        ctx.moveTo(0, snapGuides.y);
        ctx.lineTo(W, snapGuides.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  useEffect(() => {
    drawCover(true);
    // Keep project.cover.dataUrl automatically synced so Step 4 / X extension always has the latest 5:2 PNG
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        drawCover(false);
        const synced = canvas.toDataURL("image/png");
        if (synced && synced !== project.cover.dataUrl) {
          updateCover({ dataUrl: synced });
        }
        drawCover(true);
      } catch {
        // ignore in jsdom
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [
    theme,
    layout,
    fontMeta,
    displayTitle,
    displaySubtitle,
    displayBadge,
    project.cover.pills,
    author.handle,
    logoX,
    logoY,
    logoSize,
    titleX,
    titleY,
    titleSize,
    subtitleX,
    subtitleY,
    subtitleSize,
    badgeX,
    badgeY,
    badgeSize,
    hideTitle,
    hideSubtitle,
    hideBadge,
    hideHandle,
    hideText,
    imgVersion,
    activeDrag,
    hoverTarget,
    snapGuides,
  ]);

  const toCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1500,
      y: ((e.clientY - rect.top) / rect.height) * 600,
    };
  };

  const hitTest = (x: number, y: number): DragTarget | null => {
    // Check in reverse order so top-most (logo) wins
    const boxes = hitBoxesRef.current;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return b.target;
      }
    }
    return null;
  };

  const getTargetAnchor = (t: DragTarget) => {
    if (t === "logo") return { x: logoX, y: logoY };
    if (t === "title") return { x: titleX, y: titleY };
    if (t === "subtitle") return { x: subtitleX, y: subtitleY };
    return { x: badgeX, y: badgeY };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    const hit = hitTest(pt.x, pt.y);
    if (!hit) return;
    setSelectedTarget(hit);
    const anchor = getTargetAnchor(hit);
    dragRef.current = {
      target: hit,
      dx: pt.x - anchor.x,
      dy: pt.y - anchor.y,
    };
    setActiveDrag(hit);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    if (!dragRef.current) {
      setHoverTarget(hitTest(pt.x, pt.y));
      return;
    }
    const { target, dx, dy } = dragRef.current;
    const rawX = Math.max(30, Math.min(1470, Math.round(pt.x - dx)));
    const rawY = Math.max(40, Math.min(570, Math.round(pt.y - dy)));

    const snap = computeCanvasSnap({
      x: rawX,
      y: rawY,
      anchor:
        target === "logo"
          ? "logo"
          : layoutPreset.align === "center"
          ? "center"
          : "left",
      boxSize: target === "logo" ? logoSize : 0,
    });
    setSnapGuides({ x: snap.guideX, y: snap.guideY });

    if (target === "logo") {
      updateCover({
        brandLogoX: Math.min(1500 - logoSize - 20, snap.x),
        brandLogoY: Math.min(600 - logoSize - 20, snap.y),
      });
    } else if (target === "title") {
      updateCover({ titleX: snap.x, titleY: snap.y });
    } else if (target === "subtitle") {
      updateCover({ subtitleX: snap.x, subtitleY: snap.y });
    } else if (target === "badge") {
      updateCover({ badgeX: snap.x, badgeY: snap.y });
    }
  };

  const handleCanvasMouseUp = () => {
    if (dragRef.current) {
      dragRef.current = null;
      setActiveDrag(null);
      setSnapGuides({ x: null, y: null });
    }
  };

  const handleSwitchLayout = (nextLayout: CoverLayout) => {
    const preset = getLayoutPreset(nextLayout);
    updateCover({
      layout: nextLayout,
      theme: preset.recommendedTheme,
      titleX: preset.titleX,
      titleY: preset.titleY,
      titleSize: preset.titleSize,
      subtitleX: preset.subtitleX,
      subtitleY: preset.subtitleY,
      badgeX: preset.badgeX,
      badgeY: preset.badgeY,
      brandLogoX: preset.logoX,
      brandLogoY: preset.logoY,
      brandLogoSize: preset.logoSize,
    });
  };

  const handleResetPositions = () => {
    const preset = getLayoutPreset(layout);
    updateCover({
      titleX: preset.titleX,
      titleY: preset.titleY,
      titleSize: preset.titleSize,
      subtitleX: preset.subtitleX,
      subtitleY: preset.subtitleY,
      subtitleSize: 28,
      badgeX: preset.badgeX,
      badgeY: preset.badgeY,
      badgeSize: 22,
      hideTitle: false,
      hideSubtitle: false,
      hideBadge: false,
      hideHandle: false,
      hideText: false,
      brandLogoX: preset.logoX,
      brandLogoY: preset.logoY,
      brandLogoSize: preset.logoSize,
    });
  };

  const handleAiGenerateCover = async () => {
    setCoverNotice(null);
    setGeneratingCover(true);
    try {
      const res = await fetch("/api/ai/cover-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: displayTitle,
          subtitle: displaySubtitle,
          styleHint,
          provider: {
            id: currentProvider.id,
            protocol: currentProvider.protocol,
            apiKey: currentProvider.apiKey,
            baseUrl: currentProvider.baseUrl,
            model: currentProvider.model,
          },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        imageDataUrl?: string;
        prompt?: string;
        error?: string;
      };
      if (res.ok && data.imageDataUrl) {
        updateCover({
          aiBgDataUrl: data.imageDataUrl,
          dataUrl: data.imageDataUrl,
        });
        setCoverNotice("AI 5:2 封面底图已生成 已自动裁切适配 1500×600");
      } else {
        if (data.prompt) {
          try {
            await navigator.clipboard.writeText(data.prompt);
            setCopiedArtPrompt(true);
            setTimeout(() => setCopiedArtPrompt(false), 2500);
          } catch {
            // ignore
          }
        }
        setCoverNotice(data.error || "AI 生图失败 请检查 API Key 与生图权限");
      }
    } catch {
      setCoverNotice("请求 AI 生图接口失败 请检查网络");
    } finally {
      setGeneratingCover(false);
    }
  };

  const handlePickBrandLogo = async (name: string, domain: string) => {
    setLoadingLogo(true);
    setCoverNotice(null);
    try {
      const res = await fetch(
        `/api/tools/brand-logo?domain=${encodeURIComponent(domain)}`
      );
      const data = (await res.json()) as {
        ok?: boolean;
        dataUrl?: string;
        error?: string;
      };
      if (res.ok && data.dataUrl) {
        updateCover({
          brandName: name,
          brandLogoDataUrl: data.dataUrl,
          brandLogoX: project.cover.brandLogoX ?? 1160,
          brandLogoY: project.cover.brandLogoY ?? 200,
          brandLogoSize: project.cover.brandLogoSize ?? 200,
        });
        setCoverNotice(`已加载 ${name} 官方 Logo，画布上文字和 Logo 都可直接拖动`);
      } else {
        setCoverNotice(data.error || "获取 Logo 失败");
      }
    } finally {
      setLoadingLogo(false);
    }
  };

  const handleAiRandomizeCopy = async () => {
    setRandomizingCopy(true);
    setCoverNotice(null);
    const nextLayout =
      COVER_LAYOUTS[Math.floor(Math.random() * COVER_LAYOUTS.length)].id;
    const nextFont =
      COVER_FONTS[Math.floor(Math.random() * COVER_FONTS.length)].id;
    const nextTheme =
      COVER_THEMES[Math.floor(Math.random() * COVER_THEMES.length)].id;
    const coords = getDefaultCoords(nextLayout);

    try {
      if (isApiReady) {
        const res = await fetch("/api/ai/ideate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "cover-copy",
            provider: {
              id: currentProvider.id,
              protocol: currentProvider.protocol,
              apiKey: currentProvider.apiKey,
              baseUrl: currentProvider.baseUrl,
              model: currentProvider.model,
            },
            articleTitle: project.activeTitle,
            sectionContent: project.intro,
            voiceRules: author.voiceRules,
          }),
        });
        const data = (await res.json()) as {
          coverCopy?: { title: string; subtitle: string; badge: string };
        };
        if (res.ok && data.coverCopy) {
          updateCover({
            layout: nextLayout,
            font: nextFont,
            theme: nextTheme,
            ...coords,
            title: data.coverCopy.title,
            subtitle: data.coverCopy.subtitle,
            badge: data.coverCopy.badge,
          });
          setCoverNotice("AI 已重新生成一版封面文案与风格");
          return;
        }
      }

      const titles = [
        ...(project.titleCandidates ?? []),
        project.activeTitle,
        project.selectedHotTopic?.zhSummary?.split(/[。！？]/)[0] || "",
      ]
        .map((t) => t.trim())
        .filter(Boolean);
      const pickedTitle =
        titles.length > 0
          ? titles[Math.floor(Math.random() * titles.length)].slice(0, 20)
          : "深度一线实测判断";
      const subPool = [
        "一手出处核查 去掉废话直接给结论",
        "正反交锋拆解 这事比表面严重得多",
        "实测数据说话 普通人该怎么应对",
        "格局已经变了 提前看清真实信号",
      ];
      const badgePool = ["DEEP DIVE", "实测拆解", "一手判断", "X-ARTICLE", "行业信号"];

      updateCover({
        layout: nextLayout,
        font: nextFont,
        theme: nextTheme,
        ...coords,
        title: pickedTitle,
        subtitle: subPool[Math.floor(Math.random() * subPool.length)],
        badge: badgePool[Math.floor(Math.random() * badgePool.length)],
      });
    } finally {
      setRandomizingCopy(false);
    }
  };

  const handleUploadCustomBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateCover({ aiBgDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportCoverPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Redraw without hover guide box before exporting clean PNG
    drawCover(false);
    const dataUrl = canvas.toDataURL("image/png");
    updateCover({ dataUrl });

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "00-cover-5x2.png";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const dragLabelMap: Record<DragTarget, string> = {
    title: "主标题",
    subtitle: "副标题",
    badge: "角标",
    logo: "主体 Logo",
  };

  return (
    <div className="space-y-10">
      {/* 5:2 Cover Studio */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              5:2 主题封面工坊（精确 1500 × 600）
            </h2>
            <p className="text-xs text-zinc-500">
              画布上主标题 副标题 角标与 Logo 均可鼠标自由拖动摆放
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCoverPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                已保存 1500×600 PNG
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                下载 5:2 高清封面 PNG
              </>
            )}
          </button>
        </div>

        {/* One-Click AI Cover Generator Bar */}
        <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={styleHint}
              onChange={(e) => setStyleHint(e.target.value)}
              placeholder="可选：视觉风格提示（如 经济学人杂志插画 / 写实科技摄影 / 极简 3D 质感）..."
              className="min-w-[220px] flex-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleAiGenerateCover()}
              disabled={generatingCover}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {generatingCover ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {generatingCover
                ? "AI 生图中..."
                : isApiReady
                ? `一键 AI 生图（${currentProvider.shortName}）`
                : "生成生图 Prompt"}
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50">
              <Upload className="h-3.5 w-3.5" />
              上传底图
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadCustomBg}
                className="hidden"
              />
            </label>

            {aiBgDataUrl && (
              <button
                type="button"
                onClick={() => updateCover({ aiBgDataUrl: undefined })}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-500 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清底图
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={hideText}
                onChange={(e) => updateCover({ hideText: e.target.checked })}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              <span>纯 AI 画面（不叠加文字）</span>
            </label>
            {!isApiReady && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-indigo-600 hover:underline"
              >
                配置 API Key 后支持一键生图与 AI 换文案
              </button>
            )}
          </div>

          {coverNotice && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs text-zinc-700">
              <span>{coverNotice}</span>
              {copiedArtPrompt && (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <Copy className="h-3 w-3" />
                  Prompt 已复制
                </span>
              )}
            </div>
          )}
        </div>

        {/* Live 1500x600 Interactive Canvas */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Move className="h-3 w-3 text-indigo-600" />
              {activeDrag
                ? `正在拖动：${dragLabelMap[activeDrag]}`
                : hoverTarget
                ? `按住可拖动：${dragLabelMap[hoverTarget]}`
                : "鼠标按住画布上的主标题、副标题、角标或 Logo 可自由拖动"}
            </span>
            <button
              type="button"
              onClick={handleResetPositions}
              className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900"
            >
              <RotateCcw className="h-3 w-3" />
              重置位置
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-zinc-200 shadow-xs">
            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={() => {
                handleCanvasMouseUp();
                setHoverTarget(null);
              }}
              className={`block aspect-[5/2] w-full bg-white ${
                activeDrag
                  ? "cursor-grabbing"
                  : hoverTarget
                  ? "cursor-grab"
                  : "cursor-default"
              }`}
            />
          </div>
        </div>

        {/* Layout / Font / Theme / Title Size / Logo Controls */}
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-12 text-xs text-zinc-500">布局</span>
            {COVER_LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => handleSwitchLayout(l.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs transition ${
                  layout === l.id
                    ? "bg-zinc-900 font-medium text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <span>{l.name}</span>
                {l.tag && (
                  <span
                    className={`rounded px-1 text-[10px] ${
                      layout === l.id
                        ? "bg-white/20 text-white"
                        : "bg-indigo-50 text-indigo-600"
                    }`}
                  >
                    {l.tag}
                  </span>
                )}
              </button>
            ))}
          </div>

          {layoutPreset.defaultPills.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-12 text-xs text-zinc-500">标签</span>
              <input
                type="text"
                value={project.cover.pills ?? ""}
                onChange={(e) => updateCover({ pills: e.target.value })}
                placeholder={`空格分隔（默认：${layoutPreset.defaultPills.join(" ")}）`}
                className="min-w-[260px] flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="w-12 text-xs text-zinc-500">字体</span>
            {COVER_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => updateCover({ font: f.id })}
                className={`rounded-lg px-2.5 py-1 text-xs transition ${
                  fontMeta.id === f.id
                    ? "bg-zinc-900 font-medium text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="w-12 text-xs text-zinc-500">配色</span>
            {COVER_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => updateCover({ theme: t.id })}
                className={`rounded-lg px-2.5 py-1 text-xs transition ${
                  theme.id === t.id
                    ? "bg-zinc-900 font-medium text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          {/* Company Logo Hero Selector + Move/Resize Controls */}
          <div className="space-y-2.5 border-t border-zinc-200/70 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                <Building2 className="h-3.5 w-3.5" />
                主体 Logo
              </span>
              {QUICK_BRANDS.map((b) => (
                <button
                  key={b.domain}
                  type="button"
                  disabled={loadingLogo}
                  onClick={() => void handlePickBrandLogo(b.name, b.domain)}
                  className={`rounded-lg px-2.5 py-1 text-xs transition ${
                    project.cover.brandName === b.name && brandLogoDataUrl
                      ? "bg-indigo-600 font-medium text-white"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-indigo-300 hover:text-indigo-700"
                  }`}
                >
                  {b.name}
                </button>
              ))}
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customDomain.trim()) {
                    e.preventDefault();
                    void handlePickBrandLogo(
                      customDomain.trim(),
                      customDomain.trim()
                    );
                  }
                }}
                placeholder="输入域名回车（如 tesla.com）"
                className="w-40 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
              />
              {brandLogoDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    updateCover({ brandLogoDataUrl: undefined, brandName: "" })
                  }
                  className="text-xs text-zinc-400 hover:text-red-600"
                >
                  移除 Logo
                </button>
              )}
            </div>

            {brandLogoDataUrl && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-600">
                <div className="flex items-center gap-1.5">
                  <span>Logo 大小</span>
                  <input
                    type="range"
                    min={80}
                    max={360}
                    value={logoSize}
                    onChange={(e) =>
                      updateCover({ brandLogoSize: Number(e.target.value) })
                    }
                    aria-label="Logo 大小"
                    className="w-24 accent-indigo-600"
                  />
                  <span className="w-10 text-[11px] text-zinc-400">
                    {logoSize}px
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateCover({ brandLogoX: 110, brandLogoY: 200 })
                    }
                    className="rounded border border-zinc-200 px-2 py-0.5 text-[11px] hover:bg-zinc-50"
                  >
                    放左侧
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCover({
                        brandLogoX: Math.round(750 - logoSize / 2),
                        brandLogoY: Math.round(300 - logoSize / 2),
                      })
                    }
                    className="rounded border border-zinc-200 px-2 py-0.5 text-[11px] hover:bg-zinc-50"
                  >
                    居中主角
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCover({
                        brandLogoX: Math.round(1380 - logoSize),
                        brandLogoY: 200,
                      })
                    }
                    className="rounded border border-zinc-200 px-2 py-0.5 text-[11px] hover:bg-zinc-50"
                  >
                    放右侧
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-zinc-500">
            封面元素编辑（可单独调字号，不要的文字可直接删掉）
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateCover({ hideHandle: !hideHandle })}
              className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                hideHandle
                  ? "border-zinc-200 bg-zinc-100 text-zinc-400 line-through"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {hideHandle ? "恢复作者名" : "删除作者名"}
            </button>
            <button
              type="button"
              disabled={randomizingCopy}
              onClick={() => void handleAiRandomizeCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
            >
              {randomizingCopy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Shuffle className="h-3 w-3" />
              )}
              AI 随机换风格与文案
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Title Card */}
          <div
            className={`space-y-2 rounded-xl border p-3 transition ${
              selectedTarget === "title"
                ? "border-indigo-300 bg-indigo-50/20"
                : "border-zinc-200 bg-zinc-50/40"
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-zinc-700">主标题</span>
              <button
                type="button"
                onClick={() => updateCover({ hideTitle: !hideTitle })}
                className="text-zinc-400 hover:text-red-600"
              >
                {hideTitle ? "恢复" : "删除"}
              </button>
            </div>
            <input
              type="text"
              value={project.cover.title}
              onChange={(e) =>
                updateCover({ title: e.target.value, hideTitle: false })
              }
              placeholder="封面主标题（清空即隐藏）"
              className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span>字号</span>
              <input
                type="range"
                min={36}
                max={100}
                value={titleSize}
                onChange={(e) =>
                  updateCover({ titleSize: Number(e.target.value) })
                }
                aria-label="主标题字号"
                className="flex-1 accent-indigo-600"
              />
              <span className="w-8 text-right">{titleSize}</span>
            </div>
          </div>

          {/* Subtitle Card */}
          <div
            className={`space-y-2 rounded-xl border p-3 transition ${
              selectedTarget === "subtitle"
                ? "border-indigo-300 bg-indigo-50/20"
                : "border-zinc-200 bg-zinc-50/40"
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-zinc-700">副标题（小字）</span>
              <button
                type="button"
                onClick={() => updateCover({ hideSubtitle: !hideSubtitle })}
                className="text-zinc-400 hover:text-red-600"
              >
                {hideSubtitle ? "恢复" : "删除"}
              </button>
            </div>
            <input
              type="text"
              value={project.cover.subtitle}
              onChange={(e) =>
                updateCover({ subtitle: e.target.value, hideSubtitle: false })
              }
              placeholder="封面副标题（清空即隐藏）"
              className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span>字号</span>
              <input
                type="range"
                min={16}
                max={60}
                value={subtitleSize}
                onChange={(e) =>
                  updateCover({ subtitleSize: Number(e.target.value) })
                }
                aria-label="副标题字号"
                className="flex-1 accent-indigo-600"
              />
              <span className="w-8 text-right">{subtitleSize}</span>
            </div>
          </div>

          {/* Badge Card */}
          <div
            className={`space-y-2 rounded-xl border p-3 transition ${
              selectedTarget === "badge"
                ? "border-indigo-300 bg-indigo-50/20"
                : "border-zinc-200 bg-zinc-50/40"
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-zinc-700">角标文字</span>
              <button
                type="button"
                onClick={() => updateCover({ hideBadge: !hideBadge })}
                className="text-zinc-400 hover:text-red-600"
              >
                {hideBadge ? "恢复" : "删除"}
              </button>
            </div>
            <input
              type="text"
              value={project.cover.badge}
              onChange={(e) =>
                updateCover({ badge: e.target.value, hideBadge: false })
              }
              placeholder="角标文字（清空即隐藏）"
              className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span>字号</span>
              <input
                type="range"
                min={14}
                max={44}
                value={badgeSize}
                onChange={(e) =>
                  updateCover({ badgeSize: Number(e.target.value) })
                }
                aria-label="角标字号"
                className="flex-1 accent-indigo-600"
              />
              <span className="w-8 text-right">{badgeSize}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Real screenshot summary */}
      <section className="space-y-3 border-t border-zinc-100 pt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-900">
            各段落配图审核状态（在 Step 2 可一键让 AI 自动抓原文图）
          </h2>
          <span className="text-xs text-zinc-500">截不到只给首评链接</span>
        </div>

        <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white">
          {project.sections.map((section, idx) => (
            <div
              key={section.id}
              className="flex items-center justify-between gap-4 px-4 py-3 text-xs"
            >
              <span className="truncate text-zinc-700">
                0{idx + 1}. {section.heading || "正文段落"}
              </span>
              <span
                className={`shrink-0 ${
                  section.imageDataUrl
                    ? "font-medium text-emerald-600"
                    : "text-zinc-400"
                }`}
              >
                {section.imageDataUrl
                  ? "已配好原图 ✓"
                  : section.imageCaption || "待 AI 自动配图"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
