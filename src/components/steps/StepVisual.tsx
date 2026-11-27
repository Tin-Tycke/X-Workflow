"use client";

import { Image as ImageIcon, SquareDashedMousePointer } from "lucide-react";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { CoverTheme } from "@/types/workflow";

const COVER_THEMES: Array<{
  id: CoverTheme;
  name: string;
  className: string;
}> = [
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
  {
    id: "minimal-light",
    name: "极简浅灰",
    className: "from-zinc-100 via-white to-zinc-200 text-zinc-900",
  },
];

export function StepVisual() {
  const { project, updateCover } = useWorkflowStore();
  const author = useSettingsStore((s) => s.author);

  const activeTheme =
    COVER_THEMES.find((t) => t.id === project.cover.theme) ?? COVER_THEMES[0];

  return (
    <div className="space-y-6">
      {/* 5:2 Cover preview skeleton */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              5:2 主题封面图预览（目标尺寸 1500 × 600）
            </h2>
          </div>
          <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] text-zinc-400">
            Milestone 2 将升级为完整 Canvas 导出 PNG
          </span>
        </div>

        {/* 5:2 aspect ratio preview */}
        <div
          className={`relative flex aspect-[5/2] w-full flex-col justify-between overflow-hidden rounded-xl border border-zinc-700/60 bg-gradient-to-br p-6 sm:p-10 ${activeTheme.className}`}
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-current/20 px-3 py-0.5 text-[11px] font-semibold tracking-wider uppercase opacity-80">
              {project.cover.badge || "X-WORKFLOW"}
            </span>
            <span className="text-xs opacity-70">{author.handle}</span>
          </div>

          <div className="max-w-2xl">
            <div className="text-xl font-bold tracking-tight sm:text-3xl">
              {project.cover.title || project.activeTitle || "输入封面主标题"}
            </div>
            <div className="mt-2 text-xs opacity-80 sm:text-sm">
              {project.cover.subtitle || "输入封面副标题说明"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={project.cover.title}
            onChange={(e) => updateCover({ title: e.target.value })}
            placeholder="封面主标题"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={project.cover.subtitle}
            onChange={(e) => updateCover({ subtitle: e.target.value })}
            placeholder="封面副标题"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={project.cover.badge}
            onChange={(e) => updateCover({ badge: e.target.value })}
            placeholder="左上角标文字"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {COVER_THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => updateCover({ theme: theme.id })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                project.cover.theme === theme.id
                  ? "border-indigo-500 bg-indigo-500/15 text-indigo-200"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {theme.name}
            </button>
          ))}
        </div>
      </section>

      {/* Red-box annotator slot */}
      <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SquareDashedMousePointer className="h-4 w-4 text-rose-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              测评截图红框标注器（章节挂载位）
            </h2>
          </div>
          <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] text-rose-300">
            Milestone 2 核心模块
          </span>
        </div>

        <p className="text-xs text-zinc-400">
          下一阶段将在此接入交互式 Canvas 画布：批量上传操作截图 → 拖拽画红框 + 自动序号 → 一键绑定至下方对应章节。
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {project.sections.map((section, idx) => (
            <div
              key={section.id}
              className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3"
            >
              <div className="text-xs font-medium text-zinc-200">
                章节 {idx + 1}：{section.heading || "未命名章节"}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">
                {section.imageCaption
                  ? `已预设图注：${section.imageCaption}`
                  : "尚未绑定操作截图"}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
