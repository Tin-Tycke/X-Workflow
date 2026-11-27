"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download } from "lucide-react";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { CoverFont, CoverLayout, CoverTheme } from "@/types/workflow";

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

export function StepVisual() {
  const { project, updateCover } = useWorkflowStore();
  const author = useSettingsStore((s) => s.author);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1500;
    const H = 600;
    canvas.width = W;
    canvas.height = H;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bgFrom);
    grad.addColorStop(1, theme.bgTo);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle accent bar
    ctx.fillStyle = theme.accent;
    if (layout === "left-editorial") {
      ctx.fillRect(80, 96, 8, 408);
    } else if (layout === "split-card") {
      ctx.globalAlpha = 0.12;
      ctx.fillRect(W - 440, 0, 440, H);
      ctx.globalAlpha = 1;
    } else if (layout === "minimal-quote") {
      ctx.fillRect(100, 120, 72, 6);
    }

    const titleWeight = fontMeta.id === "impact" ? "900" : "700";
    const titleSize = layout === "center-hero" ? 72 : 66;

    // Badge & handle
    ctx.fillStyle = theme.subText;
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

    // Main Title
    ctx.fillStyle = theme.text;
    ctx.font = `${titleWeight} ${titleSize}px ${fontMeta.cssFamily}`;
    const maxWidth =
      layout === "split-card" ? 860 : layout === "center-hero" ? 1160 : 1180;
    const lines = wrapText(ctx, displayTitle, maxWidth);

    if (layout === "center-hero") {
      ctx.textAlign = "center";
      const startY = H / 2 - ((lines.length - 1) * 86) / 2;
      lines.forEach((line, i) => {
        ctx.fillText(line, W / 2, startY + i * 86);
      });
      ctx.fillStyle = theme.subText;
      ctx.font = `400 28px ${fontMeta.cssFamily}`;
      ctx.fillText(displaySubtitle, W / 2, startY + lines.length * 86 + 24);
    } else {
      ctx.textAlign = "left";
      const xStart = layout === "left-editorial" ? 120 : 100;
      const startY = layout === "minimal-quote" ? 235 : 240;
      lines.forEach((line, i) => {
        ctx.fillText(line, xStart, startY + i * 84);
      });
      ctx.fillStyle = theme.subText;
      ctx.font = `400 28px ${fontMeta.cssFamily}`;
      ctx.fillText(displaySubtitle, xStart, startY + lines.length * 84 + 28);
    }

    // Right accent badge for split-card
    if (layout === "split-card") {
      ctx.textAlign = "center";
      ctx.fillStyle = theme.accent;
      ctx.font = `800 54px ${fontMeta.cssFamily}`;
      ctx.fillText("5:2", W - 220, H / 2 - 10);
      ctx.fillStyle = theme.subText;
      ctx.font = `500 22px ${fontMeta.cssFamily}`;
      ctx.fillText("X ARTICLE COVER", W - 220, H / 2 + 40);
    }
  }, [
    theme,
    layout,
    fontMeta,
    displayTitle,
    displaySubtitle,
    displayBadge,
    author.handle,
  ]);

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
              支持切换 4 种布局 4 套字体与配色 一键导出高清 PNG 并同步进发稿包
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

        {/* Live 1500x600 Canvas */}
        <div className="overflow-hidden rounded-2xl border border-zinc-200 shadow-xs">
          <canvas
            ref={canvasRef}
            className="block aspect-[5/2] w-full bg-white"
          />
        </div>

        {/* Layout / Font / Theme selectors */}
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
            各段落真实截图状态（在 Step 2 可上传脱敏与标红框）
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
                  ? "已挂载脱敏截图 ✓"
                  : section.imageCaption || "待上传真实截图"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
