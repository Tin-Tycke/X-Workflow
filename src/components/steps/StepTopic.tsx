"use client";

import { CheckCircle2, Sparkles, SlidersHorizontal } from "lucide-react";
import { CONTENT_MODES, getContentModeMeta } from "@/lib/templates";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface StepTopicProps {
  onOpenSettings: () => void;
}

export function StepTopic({ onOpenSettings }: StepTopicProps) {
  const { project, setMode, updateBrief, selectTopic } = useWorkflowStore();
  const { collabMode, activeProvider, providers } = useSettingsStore();
  const activeMeta = getContentModeMeta(project.mode);
  const currentProvider = providers[activeProvider];

  return (
    <div className="space-y-6">
      {/* Mode selector */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              1. 选择内容模式
            </h2>
            <p className="text-xs text-zinc-400">
              根据你的 X 长文类型选择对应结构模板
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-indigo-500/60 hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-400" />
            当前：{collabMode === "api" ? "API 自动" : "网页版协同"} ·{" "}
            {currentProvider.shortName}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CONTENT_MODES.map((mode) => {
            const selected = project.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMode(mode.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  selected
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-100">
                    {mode.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      selected
                        ? "bg-indigo-500/20 text-indigo-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {mode.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {mode.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Brief inputs */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            2. 填写选题与参考素材
          </h2>
          <p className="text-xs text-zinc-400">{activeMeta.inputHint}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="topic-keyword"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              主题关键词 / 工具或事件名称
            </label>
            <input
              id="topic-keyword"
              type="text"
              value={project.topicKeyword}
              onChange={(e) => updateBrief({ topicKeyword: e.target.value })}
              placeholder="例如：Cursor Agent 实测 / Claude Code 工作流"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="topic-angle"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              切入角度 / 核心观点
            </label>
            <input
              id="topic-angle"
              type="text"
              value={project.angleInput}
              onChange={(e) => updateBrief({ angleInput: e.target.value })}
              placeholder="例如：从普通创作者提效视角对比..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="topic-reference"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            参考文章 / 资讯要点 / 实测笔记
          </label>
          <textarea
            id="topic-reference"
            rows={4}
            value={project.referenceInput}
            onChange={(e) => updateBrief({ referenceInput: e.target.value })}
            placeholder={activeMeta.inputHint}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </section>

      {/* Topic candidates */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              3. 备选选题方向
            </h2>
            <p className="text-xs text-zinc-400">
              点击选择一个选题方向，将自动同步为 Step 2 的主标题（AI 自动生成与 Prompt 回填将在下一阶段接入）
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-1 text-[11px] text-zinc-300">
            <Sparkles className="h-3 w-3 text-indigo-400" />
            已配置 {currentProvider.shortName}
          </span>
        </div>

        {project.topicCandidates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
            暂无候选选题，可直接进入下一步手动写稿，或点击右上角恢复内置示例。
          </div>
        ) : (
          <div className="space-y-3">
            {project.topicCandidates.map((candidate) => {
              const selected = project.selectedTopicId === candidate.id;
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => selectTopic(candidate.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-zinc-100">
                      {candidate.title}
                    </div>
                    {selected && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-400" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    切入角度：{candidate.angle}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-zinc-300">
                    {candidate.keyPoints.map((point, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-indigo-400">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
