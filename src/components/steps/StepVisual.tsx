"use client";

import { useState } from "react";
import { Film, Image as ImageIcon, Loader2 } from "lucide-react";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { CoverTheme } from "@/types/workflow";

interface StepVisualProps {
  onOpenSettings: () => void;
}

const COVER_THEMES: Array<{
  id: CoverTheme;
  name: string;
  className: string;
}> = [
  {
    id: "minimal-light",
    name: "极简浅白",
    className: "from-zinc-50 via-white to-indigo-50 text-zinc-900",
  },
  {
    id: "obsidian",
    name: "极客黑曜",
    className: "from-zinc-950 via-zinc-900 to-indigo-950 text-white",
  },
  {
    id: "cyber-blue",
    name: "科技蓝紫",
    className: "from-slate-950 via-blue-950 to-indigo-900 text-white",
  },
  {
    id: "sunset-grid",
    name: "暮光渐变",
    className: "from-zinc-950 via-rose-950 to-amber-950 text-white",
  },
];

export function StepVisual({ onOpenSettings }: StepVisualProps) {
  const { project, updateCover } = useWorkflowStore();
  const { author, providers } = useSettingsStore();

  const [musePrompt, setMusePrompt] = useState("");
  const [museKind, setMuseKind] = useState<"image" | "video">("video");
  const [museLoading, setMuseLoading] = useState(false);
  const [museStatus, setMuseStatus] = useState<string | null>(null);

  const museCfg = providers.muse;
  const activeTheme =
    COVER_THEMES.find((t) => t.id === project.cover.theme) ?? COVER_THEMES[0];

  const handleMuseGenerate = async () => {
    const prompt = musePrompt.trim() || project.activeTitle;
    if (!prompt) return;
    setMuseLoading(true);
    setMuseStatus(null);
    try {
      const res = await fetch("/api/tools/muse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          kind: museKind,
          token: museCfg.apiKey,
          baseUrl: museCfg.baseUrl,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        result?: unknown;
      };
      if (!res.ok) {
        setMuseStatus(data.error || "Muse 调用失败");
        return;
      }
      setMuseStatus(
        `已提交至 useapi.net (${museKind})：${JSON.stringify(data.result).slice(0, 180)}`
      );
    } catch {
      setMuseStatus("请求 useapi.net 失败 请检查网络或配置");
    } finally {
      setMuseLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* 5:2 Cover preview */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-zinc-900">
            5:2 主题封面（1500 × 600）
          </h2>
          <div className="flex gap-1.5">
            {COVER_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => updateCover({ theme: theme.id })}
                className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                  project.cover.theme === theme.id
                    ? "bg-zinc-900 font-medium text-white"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {theme.name}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`relative flex aspect-[5/2] w-full flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-gradient-to-br p-6 shadow-xs sm:p-10 ${activeTheme.className}`}
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-current/20 px-2.5 py-0.5 text-[10px] font-medium tracking-wider uppercase opacity-75">
              {project.cover.badge || "X-WORKFLOW"}
            </span>
            <span className="text-xs opacity-65">{author.handle}</span>
          </div>

          <div className="max-w-xl">
            <div className="text-xl font-bold tracking-tight sm:text-3xl">
              {project.cover.title || project.activeTitle || "输入封面主标题"}
            </div>
            <div className="mt-2 text-xs opacity-75 sm:text-sm">
              {project.cover.subtitle || "输入封面副标题"}
            </div>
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

      {/* Muse useapi.net image / video module */}
      <section className="space-y-3 border-t border-zinc-100 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-zinc-900">
              Muse 出图出视频（muse-video / useapi.net）
            </h2>
            <p className="text-xs text-zinc-500">
              通过 useapi.net 中转调用你 Muse 账号的订阅额度（提醒：useapi 需 $15/月 建议仅绑小号）
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            {museCfg.apiKey.trim() ? "已填 USEAPI_TOKEN" : "配置 USEAPI_TOKEN"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMuseKind("video")}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              museKind === "video"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            生成视频
          </button>
          <button
            type="button"
            onClick={() => setMuseKind("image")}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              museKind === "image"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            生成配图
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={musePrompt}
            onChange={(e) => setMusePrompt(e.target.value)}
            placeholder="输入 Muse 画面描述（留空默认用当前主标题）"
            className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleMuseGenerate()}
            disabled={museLoading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {museLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            调用 Muse
          </button>
        </div>

        {museStatus && (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-700">
            {museStatus}
          </div>
        )}
      </section>

      {/* Real screenshot slots */}
      <section className="space-y-3 border-t border-zinc-100 pt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-900">
            真实截图挂载位（绝不用文字卡充数）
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
              <span className="shrink-0 text-zinc-400">
                {section.imageCaption ? section.imageCaption : "待截真实图"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
