"use client";

import { useState } from "react";
import { Check, Copy, FileDown } from "lucide-react";
import { exportToDocxBlob, exportToMarkdown } from "@/lib/exporter";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

export function StepExport() {
  const project = useWorkflowStore((s) => s.project);
  const { author } = useSettingsStore();

  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const markdown = exportToMarkdown(project, author.handle);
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
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-zinc-200">导出发布稿</h2>
          <p className="mt-1 text-xs text-zinc-500">
            {project.sections.length} 个章节 · 约 {wordCount} 字
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3.5 py-2 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                已复制
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                复制 Markdown
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportDocx}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-950 transition hover:bg-white disabled:opacity-60"
          >
            <FileDown className="h-3.5 w-3.5" />
            {exporting ? "生成中..." : "导出 .docx"}
          </button>
        </div>
      </section>

      <pre className="max-h-[460px] overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-800/70 bg-zinc-900/30 p-6 font-mono text-xs leading-relaxed text-zinc-300">
        {markdown}
      </pre>
    </div>
  );
}
