"use client";

import { Plus, Trash2 } from "lucide-react";
import { useWorkflowStore } from "@/store/useWorkflowStore";

export function StepDraft() {
  const {
    project,
    setActiveTitle,
    setIntro,
    setCta,
    addSection,
    updateSection,
    removeSection,
  } = useWorkflowStore();

  return (
    <div className="space-y-10">
      {/* Collected Intel Reference (collapsible) */}
      {project.referenceInput.trim() && (
        <details className="rounded-xl border border-zinc-800/80 bg-zinc-900/30 px-4 py-3 text-xs text-zinc-400">
          <summary className="cursor-pointer font-medium text-zinc-300 select-none">
            已带入的情报与参考素材（点击展开 / 收起）
          </summary>
          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap font-sans leading-relaxed text-zinc-400">
            {project.referenceInput}
          </pre>
        </details>
      )}

      {/* Title */}
      <section className="space-y-3">
        <label className="block text-xs text-zinc-400">主标题</label>
        <input
          type="text"
          value={project.activeTitle}
          onChange={(e) => setActiveTitle(e.target.value)}
          placeholder="输入 X 长文主标题..."
          className="w-full border-b border-zinc-800 bg-transparent pb-3 text-xl font-semibold text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
        />

        {project.titleCandidates.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {project.titleCandidates.map((title, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveTitle(title)}
                className={`max-w-full truncate rounded-full border px-3 py-1 text-xs transition ${
                  project.activeTitle === title
                    ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-200"
                    : "border-zinc-800/80 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
                }`}
              >
                备选 {idx + 1}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Intro */}
      <section className="space-y-2">
        <label
          htmlFor="article-intro"
          className="block text-xs text-zinc-400"
        >
          开头引言
        </label>
        <textarea
          id="article-intro"
          rows={3}
          value={project.intro}
          onChange={(e) => setIntro(e.target.value)}
          placeholder="用 2-3 句话抛出痛点或核心结论..."
          className="w-full rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:bg-zinc-900 focus:outline-none"
        />
      </section>

      {/* Sections */}
      <section className="space-y-6 border-t border-zinc-900 pt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-200">
            正文分段（{project.sections.length}）
          </h2>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            <Plus className="h-3.5 w-3.5" />
            添加章节
          </button>
        </div>

        <div className="space-y-8">
          {project.sections.map((section, idx) => (
            <div key={section.id} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-zinc-500">
                  0{idx + 1}
                </span>
                <input
                  type="text"
                  value={section.heading}
                  onChange={(e) =>
                    updateSection(section.id, { heading: e.target.value })
                  }
                  placeholder="章节小标题"
                  className="flex-1 bg-transparent text-sm font-semibold text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  aria-label={`删除章节 ${idx + 1}`}
                  className="rounded p-1 text-zinc-600 transition hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <textarea
                rows={4}
                value={section.content}
                onChange={(e) =>
                  updateSection(section.id, { content: e.target.value })
                }
                placeholder="输入该章节正文..."
                className="w-full rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:bg-zinc-900 focus:outline-none"
              />

              <input
                type="text"
                value={section.imageCaption ?? ""}
                onChange={(e) =>
                  updateSection(section.id, { imageCaption: e.target.value })
                }
                placeholder="配图 / 红框截图说明（选填）"
                className="w-full bg-transparent px-1 text-xs text-zinc-400 placeholder:text-zinc-600 focus:text-zinc-200 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="space-y-2 border-t border-zinc-900 pt-8">
        <label htmlFor="article-cta" className="block text-xs text-zinc-400">
          结尾 CTA
        </label>
        <textarea
          id="article-cta"
          rows={2}
          value={project.cta}
          onChange={(e) => setCta(e.target.value)}
          placeholder="引导点赞、收藏或评论互动..."
          className="w-full rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:bg-zinc-900 focus:outline-none"
        />
      </section>
    </div>
  );
}
