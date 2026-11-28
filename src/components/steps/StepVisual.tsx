"use client";

import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  Download,
  Loader2,
  Move,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { validateProviderConfig } from "@/lib/providers";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { CoverFont, CoverLayout, CoverTheme } from "@/types/workflow";

interface StepVisualProps {
  onOpenSettings: () => void;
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
    bgFrom: "#09090b",
    bgTo: "#1e1b4b",
    text: "#ffffff",
    subText: "#a1a1aa",
    accent: "#818cf8",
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

const COVER_LAYOUTS: Array<{ id: CoverLayout; name: string }> = [
  { id: "left-editorial", name: "左对齐编辑风" },
  { id: "center-hero", name: "居中大字报" },
  { id: "split-card", name: "左右分栏" },
  { id: "minimal-quote", name: "极简留白金句" },
];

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

export function StepVisual({ onOpenSettings }: StepVisualProps) {
  const { project, updateCover } = useWorkflowStore();
  const { author, collabMode, activeProvider, providers } = useSettingsStore();
  const currentProvider = providers[activeProvider];
  const isApiReady =
    collabMode === "api" && validateProviderConfig(currentProvider).valid;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const [savedNotice, setSavedNotice] = useState(false);
  const [styleHint, setStyleHint] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [loadingLogo, setLoadingLogo] = useState(false);
  const [generatingCover, setGeneratingCover] = useState(false);
  const [randomizingCopy, setRandomizingCopy] = useState(false);
  const [draggingLogo, setDraggingLogo] = useState(false);
  const [coverNotice, setCoverNotice] = useState<string | null>(null);
  const [copiedArtPrompt, setCopiedArtPrompt] = useState(false);
  const [imgVersion, setImgVersion] = useState(0);

  const theme =
    COVER_THEMES.find((t) => t.id === project.cover.theme) ?? COVER_THEMES[0];
  const layout = project.cover.layout ?? "left-editorial";
  const fontMeta =
    COVER_FONTS.find((f) => f.id === (project.cover.font ?? "sans")) ??
    COVER_FONTS[0];

  const displayTitle =
    project.cover.title || project.activeTitle || "输入 5:2 封面主标题";
  const displaySubtitle =
    project.cover.subtitle || "简洁副标题 一眼看懂核心判断";
  const displayBadge = project.cover.badge || "X-WORKFLOW";
  const aiBgDataUrl = project.cover.aiBgDataUrl;
  const brandLogoDataUrl = project.cover.brandLogoDataUrl;
  const logoSize = project.cover.brandLogoSize ?? 200;
  const logoX = project.cover.brandLogoX ?? 1180;
  const logoY = project.cover.brandLogoY ?? 200;
  const hideText = Boolean(project.cover.hideText);

  // Preload AI background image into ref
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

  // Preload Brand Logo image into ref for smooth 60fps dragging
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

  // Render 1500x600 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1500;
    const H = 600;
    canvas.width = W;
    canvas.height = H;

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

      ctx.fillStyle = theme.accent;
      if (layout === "left-editorial") {
        ctx.fillRect(80, 96, 8, 408);
      } else if (layout === "split-card" && !hasPhotoBg) {
        ctx.globalAlpha = 0.1;
        ctx.fillRect(W - 440, 0, 440, H);
        ctx.globalAlpha = 1;
      } else if (layout === "minimal-quote") {
        ctx.fillRect(100, 120, 72, 6);
      }

      const titleWeight = fontMeta.id === "impact" ? "900" : "700";
      const titleSize = layout === "center-hero" ? 72 : 66;

      ctx.fillStyle = subColor;
      ctx.font = `600 22px ${fontMeta.cssFamily}`;
      if (layout === "center-hero") {
        ctx.textAlign = "center";
        ctx.fillText(`${displayBadge}   ${author.handle}`, W / 2, 110);
      } else {
        ctx.textAlign = "left";
        const xStart = layout === "left-editorial" ? 120 : 100;
        ctx.fillText(displayBadge, xStart, 100);
        ctx.textAlign = "right";
        ctx.fillText(author.handle, W - 90, 100);
      }

      ctx.fillStyle = textColor;
      ctx.font = `${titleWeight} ${titleSize}px ${fontMeta.cssFamily}`;
      const maxWidth =
        layout === "split-card" ? 860 : layout === "center-hero" ? 1160 : 1140;
      const lines = wrapText(ctx, displayTitle, maxWidth);

      if (layout === "center-hero") {
        ctx.textAlign = "center";
        const startY = H / 2 - ((lines.length - 1) * 86) / 2;
        lines.forEach((line, i) => {
          ctx.fillText(line, W / 2, startY + i * 86);
        });
        ctx.fillStyle = subColor;
        ctx.font = `400 28px ${fontMeta.cssFamily}`;
        ctx.fillText(displaySubtitle, W / 2, startY + lines.length * 86 + 24);
      } else {
        ctx.textAlign = "left";
        const xStart = layout === "left-editorial" ? 120 : 100;
        const startY = layout === "minimal-quote" ? 235 : 240;
        lines.forEach((line, i) => {
          ctx.fillText(line, xStart, startY + i * 84);
        });
        ctx.fillStyle = subColor;
        ctx.font = `400 28px ${fontMeta.cssFamily}`;
        ctx.fillText(displaySubtitle, xStart, startY + lines.length * 84 + 28);
      }
    }

    // Draw draggable/resizable Brand Logo
    const logoImg = logoImgRef.current;
    if (logoImg) {
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.shadowColor = "rgba(0,0,0,0.18)";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      const pad = Math.round(logoSize * 0.12);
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
    }
  }, [
    theme,
    layout,
    fontMeta,
    displayTitle,
    displaySubtitle,
    displayBadge,
    author.handle,
    logoX,
    logoY,
    logoSize,
    hideText,
    imgVersion,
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

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!brandLogoDataUrl) return;
    const pt = toCanvasCoords(e);
    const pad = Math.round(logoSize * 0.15);
    if (
      pt.x >= logoX - pad &&
      pt.x <= logoX + logoSize + pad &&
      pt.y >= logoY - pad &&
      pt.y <= logoY + logoSize + pad
    ) {
      dragOffsetRef.current = { dx: pt.x - logoX, dy: pt.y - logoY };
      setDraggingLogo(true);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingLogo || !dragOffsetRef.current) return;
    const pt = toCanvasCoords(e);
    const nextX = Math.max(
      20,
      Math.min(1500 - logoSize - 20, Math.round(pt.x - dragOffsetRef.current.dx))
    );
    const nextY = Math.max(
      20,
      Math.min(600 - logoSize - 20, Math.round(pt.y - dragOffsetRef.current.dy))
    );
    updateCover({ brandLogoX: nextX, brandLogoY: nextY });
  };

  const handleCanvasMouseUp = () => {
    if (draggingLogo) {
      setDraggingLogo(false);
      dragOffsetRef.current = null;
    }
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
        setCoverNotice(`已加载 ${name} 官方 Logo，直接在上方画布拖拽可自由移动位置`);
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
            title: data.coverCopy.title,
            subtitle: data.coverCopy.subtitle,
            badge: data.coverCopy.badge,
          });
          setCoverNotice("AI 已重新生成一版封面文案与风格");
          return;
        }
      }

      // Smart local fallback rotation when no API Key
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
              AI 生图 + AI 随机换封面文案 + 主体 Logo 可在画布直接拖拽移动和缩放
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

        {/* Live 1500x600 Canvas with Draggable Logo */}
        <div className="overflow-hidden rounded-2xl border border-zinc-200 shadow-xs">
          <canvas
            ref={canvasRef}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
            className={`block aspect-[5/2] w-full bg-white ${
              draggingLogo
                ? "cursor-grabbing"
                : brandLogoDataUrl
                ? "cursor-grab"
                : "cursor-default"
            }`}
          />
        </div>

        {/* Layout / Font / Theme / Draggable Logo Controls */}
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-12 text-xs text-zinc-500">布局</span>
            {COVER_LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => updateCover({ layout: l.id })}
                className={`rounded-lg px-2.5 py-1 text-xs transition ${
                  layout === l.id
                    ? "bg-zinc-900 font-medium text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>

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
                <span className="inline-flex items-center gap-1 font-medium text-indigo-700">
                  <Move className="h-3.5 w-3.5" />
                  可在画布直接拖动 Logo
                </span>
                <div className="flex items-center gap-1.5">
                  <span>大小</span>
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

        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-500">
            封面文字（支持 AI 随机换一版文案与风格）
          </span>
          <button
            type="button"
            disabled={randomizingCopy}
            onClick={() => void handleAiRandomizeCopy()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
          >
            {randomizingCopy ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Shuffle className="h-3 w-3" />
            )}
            AI 随机换风格与文案
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={project.cover.title}
            onChange={(e) => updateCover({ title: e.target.value })}
            placeholder="封面主标题"
            className="rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={project.cover.subtitle}
            onChange={(e) => updateCover({ subtitle: e.target.value })}
            placeholder="封面副标题"
            className="rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={project.cover.badge}
            onChange={(e) => updateCover({ badge: e.target.value })}
            placeholder="角标文字"
            className="rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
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
