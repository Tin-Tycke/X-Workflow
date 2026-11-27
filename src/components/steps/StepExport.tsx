"use client";

import { useState } from "react";
import { Check, Copy, FileDown } from "lucide-react";
import { exportToDocxBlob, exportToMarkdown } from "@/lib/exporter";
import { getContentModeMeta } from "@/lib/templates";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

export function StepExport() {
  const project = useWorkflowStore((s) => s.project);
  const { author, collabMode, activeProvider, providers } = useSettingsStore();

  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const markdown = exportToMarkdown(project, author.handle);
  const modeMeta = getContentModeMeta(project.mode);
  const wordCount =
    project.activeTitle.length +
    project.intro.length +
    project.sections.reduce(
      (sum, s) => sum + s.heading.length + s.content.length,
      0
    ) +
    project.cta.length;

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleExportDocx = async () => {
    setExporting(true);
    try {
      const blob = await exportToDocxBlob(project, author.handle);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeTitle = (project.activeTitle || "x-workflow-article")
        .replace(/[\\/:*?"<>|]/g, "")
        .slice(0, 40);
      link.href = url;
      link.download = `${safeTitle || "x-workflow-article"}.docx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary & Export actions */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              导出完整 Word（.docx）与 X 发布稿
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              模式：{modeMeta.name} · 共 {project.sections.length} 个章节 · 约{" "}
              {wordCount} 字 · AI 配置：
              {collabMode === "api" ? "API" : "网页版"} /{" "}
              {providers[activeProvider].shortName}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  已复制 Markdown
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  一键复制 Markdown
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportDocx}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              <FileDown className="h-3.5 w-3.5" />
              {exporting ? "正在生成 .docx..." : "一键导出 .docx"}
            </button>
          </div>
        </div>
      </section>

      {/* Markdown Preview */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h3 className="mb-3 text-sm font-semibold text-zinc-200">
          发布稿预览（Markdown / 纯文本）
        </h3>
        <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-300">
          {markdown}
        </pre>
      </section>
    </div>
  );
}
