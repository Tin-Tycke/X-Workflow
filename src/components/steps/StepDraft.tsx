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
    <div className="space-y-6">
      {/* Title section */}
      <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            文章主标题与高点击候选
          </h2>
          <p className="text-xs text-zinc-400">
            可点击下方候选一键切换，或直接手动润色
          </p>
        </div>

        <input
          type="text"
          value={project.activeTitle}
          onChange={(e) => setActiveTitle(e.target.value)}
          placeholder="输入你的 X 长文主标题..."
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
        />

        {project.titleCandidates.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {project.titleCandidates.map((title, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveTitle(title)}
                className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                  project.activeTitle === title
                    ? "border-indigo-500 bg-indigo-500/15 text-indigo-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                候选 {idx + 1}：{title}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Intro */}
      <section className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <label
          htmlFor="article-intro"
          className="block text-sm font-semibold text-zinc-100"
        >
          开头引言（Hook）
        </label>
        <textarea
          id="article-intro"
          rows={3}
          value={project.intro}
          onChange={(e) => setIntro(e.target.value)}
          placeholder="用 2-3 句话抛出痛点或反常识结论，吸引读者继续往下看..."
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-100 focus:border-indigo-500 focus:outline-none"
        />
      </section>

      {/* Sections */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              模块化章节（{project.sections.length} 段）
            </h2>
            <p className="text-xs text-zinc-400">
              每个章节支持独立挂载配图说明或红框操作截图
            </p>
          </div>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            新增章节
          </button>
        </div>

        <div className="space-y-3">
          {project.sections.map((section, idx) => (
            <div
              key={section.id}
              className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-xs font-semibold text-zinc-300">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={section.heading}
                  onChange={(e) =>
                    updateSection(section.id, { heading: e.target.value })
                  }
                  placeholder="章节小标题"
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-sm font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  aria-label={`删除章节 ${idx + 1}`}
                  className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <textarea
                rows={4}
                value={section.content}
                onChange={(e) =>
                  updateSection(section.id, { content: e.target.value })
                }
                placeholder="输入该章节正文内容..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm leading-relaxed text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />

              <input
                type="text"
                value={section.imageCaption ?? ""}
                onChange={(e) =>
                  updateSection(section.id, { imageCaption: e.target.value })
                }
                placeholder="可选：配图 / 红框截图说明（如：图 1：点击右上角 API 设置）"
                className="w-full rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-1.5 text-xs text-zinc-300 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <label
          htmlFor="article-cta"
          className="block text-sm font-semibold text-zinc-100"
        >
          结尾总结 / CTA
        </label>
        <textarea
          id="article-cta"
          rows={2}
          value={project.cta}
          onChange={(e) => setCta(e.target.value)}
          placeholder="引导点赞、收藏、转发或评论互动..."
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
        />
      </section>
    </div>
  );
}
