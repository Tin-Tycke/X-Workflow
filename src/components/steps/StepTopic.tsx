"use client";

import { CheckCircle2 } from "lucide-react";
import { CONTENT_MODES, getContentModeMeta } from "@/lib/templates";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface StepTopicProps {
  onOpenSettings: () => void;
}

export function StepTopic({ onOpenSettings }: StepTopicProps) {
  const { project, setMode, updateBrief, selectTopic } = useWorkflowStore();
  const activeMeta = getContentModeMeta(project.mode);

  return (
    <div className="space-y-10">
      {/* Mode selector - compact pills */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-200">内容模式</h2>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-xs text-zinc-500 transition hover:text-zinc-300"
          >
            配置 AI / API →
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {CONTENT_MODES.map((mode) => {
            const selected = project.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMode(mode.id)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                  selected
                    ? "border-indigo-500/70 bg-indigo-500/10 text-indigo-200"
                    : "border-zinc-800/80 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {mode.name}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-zinc-500">{activeMeta.description}</p>
      </section>

      {/* Brief inputs - airy, no heavy wrapper box */}
      <section className="space-y-5 border-t border-zinc-900 pt-8">
        <h2 className="text-sm font-medium text-zinc-200">选题与素材</h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="topic-keyword"
              className="mb-2 block text-xs text-zinc-400"
            >
              主题关键词 / 工具名称
            </label>
            <input
              id="topic-keyword"
              type="text"
              value={project.topicKeyword}
              onChange={(e) => updateBrief({ topicKeyword: e.target.value })}
              placeholder="例如：Cursor Agent 实测"
              className="w-full rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:bg-zinc-900 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="topic-angle"
              className="mb-2 block text-xs text-zinc-400"
            >
              切入角度
            </label>
            <input
              id="topic-angle"
              type="text"
              value={project.angleInput}
              onChange={(e) => updateBrief({ angleInput: e.target.value })}
              placeholder="例如：从普通创作者提效视角对比..."
              className="w-full rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:bg-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="topic-reference"
            className="mb-2 block text-xs text-zinc-400"
          >
            参考素材 / 实测笔记
          </label>
          <textarea
            id="topic-reference"
            rows={4}
            value={project.referenceInput}
            onChange={(e) => updateBrief({ referenceInput: e.target.value })}
            placeholder={activeMeta.inputHint}
            className="w-full rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:bg-zinc-900 focus:outline-none"
          />
        </div>
      </section>

      {/* Topic candidates - clean list */}
      {project.topicCandidates.length > 0 && (
        <section className="space-y-3 border-t border-zinc-900 pt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-200">备选选题</h2>
            <span className="text-xs text-zinc-500">点击选中并同步标题</span>
          </div>

          <div className="space-y-2.5">
            {project.topicCandidates.map((candidate) => {
              const selected = project.selectedTopicId === candidate.id;
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => selectTopic(candidate.id)}
                  className={`w-full rounded-xl border px-4 py-3.5 text-left transition ${
                    selected
                      ? "border-indigo-500/60 bg-indigo-500/5"
                      : "border-zinc-800/70 bg-transparent hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-medium text-zinc-100">
                      {candidate.title}
                    </span>
                    {selected && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {candidate.angle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
