"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Link2,
  Wand2,
} from "lucide-react";
import { exportToDocxBlob, exportToMarkdown } from "@/lib/exporter";
import { formatXPostBody, runPublishChecks } from "@/lib/publishing";
import { sanitizeVoiceText } from "@/lib/styleRules";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

export function StepExport() {
  const { project, setActiveTitle, setIntro, setCta, updateSection } =
    useWorkflowStore();
  const { author } = useSettingsStore();

  const [copiedBody, setCopiedBody] = useState(false);
  const [copiedLinks, setCopiedLinks] = useState(false);
  const [exporting, setExporting] = useState(false);

  const report = runPublishChecks(project);
  const xBody = formatXPostBody(project);
  const markdown = exportToMarkdown(project, author.handle);

  const handleAutoFix = () => {
    setActiveTitle(sanitizeVoiceText(project.activeTitle));
    setIntro(sanitizeVoiceText(project.intro));
    setCta(sanitizeVoiceText(project.cta));
    for (const sec of project.sections) {
      updateSection(sec.id, {
        heading: sanitizeVoiceText(sec.heading),
        content: sanitizeVoiceText(sec.content),
      });
    }
  };

  const handleCopyXBody = async () => {
    try {
      await navigator.clipboard.writeText(xBody);
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    } catch {
      setCopiedBody(false);
    }
  };

  const handleCopyLinks = async () => {
    const linksText = (project.firstReplyLinks ?? []).join("\n");
    if (!linksText) return;
    try {
      await navigator.clipboard.writeText(linksText);
      setCopiedLinks(true);
      setTimeout(() => setCopiedLinks(false), 2000);
    } catch {
      setCopiedLinks(false);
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
      {/* Social Publishing Pre-flight Checklist */}
      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              发稿前核查（social_publishing）
            </h2>
            <p className="text-xs text-zinc-500">
              通过 {report.passedCount} / {report.totalCount} 项{" "}
              {report.ready ? "已满足发稿红线" : "存在红线项未通过"}
            </p>
          </div>
          {!report.ready && (
            <button
              type="button"
              onClick={handleAutoFix}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-800"
            >
              <Wand2 className="h-3.5 w-3.5" />
              一键修复口吻问题
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {report.items.map((item) => (
            <div
              key={item.id}
              className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                item.passed
                  ? "border-emerald-200/80 bg-white text-zinc-700"
                  : item.severity === "error"
                  ? "border-red-200 bg-red-50/60 text-red-900"
                  : "border-amber-200 bg-amber-50/60 text-amber-900"
              }`}
            >
              {item.passed ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    item.severity === "error"
                      ? "text-red-600"
                      : "text-amber-600"
                  }`}
                />
              )}
              <div>
                <div className="font-medium">{item.label}</div>
                <div className="text-[11px] opacity-80">{item.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Export actions */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium text-zinc-900">一键发稿与归档</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            主帖与首评链接分离复制 可直接贴到 X 发布
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyXBody}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
          >
            {copiedBody ? (
              <>
                <Check className="h-3.5 w-3.5" />
                已复制主帖
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                复制主帖正文
              </>
            )}
          </button>

          {(project.firstReplyLinks ?? []).length > 0 && (
            <button
              type="button"
              onClick={handleCopyLinks}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              {copiedLinks ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  已复制首评
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  复制首评链接（{project.firstReplyLinks.length}）
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleExportDocx}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            <FileDown className="h-3.5 w-3.5" />
            {exporting ? "生成中..." : "导出 .docx"}
          </button>
        </div>
      </section>

      <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 font-mono text-xs leading-relaxed text-zinc-700">
        {markdown}
      </pre>
    </div>
  );
}
