"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  FolderDown,
  Languages,
  Link2,
  Loader2,
  Wand2,
} from "lucide-react";
import { exportToDocxBlob, exportToMarkdown } from "@/lib/exporter";
import { validateProviderConfig } from "@/lib/providers";
import { formatXPostBody, runPublishChecks } from "@/lib/publishing";
import type { GeneratedDraftPayload } from "@/lib/research";
import { sanitizeVoiceText } from "@/lib/styleRules";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

export function StepExport() {
  const {
    project,
    setActiveTitle,
    setIntro,
    setCta,
    updateSection,
    convertProjectScript,
    applyGeneratedDraft,
    setStep,
  } = useWorkflowStore();
  const { author, collabMode, activeProvider, providers } = useSettingsStore();
  const currentProvider = providers[activeProvider];
  const isApiReady =
    collabMode === "api" && validateProviderConfig(currentProvider).valid;

  const [copiedBody, setCopiedBody] = useState(false);
  const [copiedLinks, setCopiedLinks] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [packing, setPacking] = useState(false);
  const [localizing, setLocalizing] = useState(false);
  const [localizeNotice, setLocalizeNotice] = useState<string | null>(null);
  const [packResult, setPackResult] = useState<{
    dir?: string;
    files?: string[];
    error?: string;
  } | null>(null);

  const report = runPublishChecks(project);
  const xBody = formatXPostBody(project);
  const markdown = exportToMarkdown(project, author.handle);
  const attachedImages = project.sections
    .map((s, idx) => ({
      index: idx,
      heading: s.heading,
      dataUrl: s.imageDataUrl,
    }))
    .filter((x): x is { index: number; heading: string; dataUrl: string } =>
      Boolean(x.dataUrl)
    );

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

  const handleAiLocalize = async (targetLanguage: "zh-CN" | "zh-TW" | "en") => {
    setLocalizeNotice(null);
    if (!isApiReady) {
      setLocalizeNotice(
        "AI 地道改写需要配置 API Key（简繁即时转换无需 API，可直接点左侧按钮）"
      );
      return;
    }
    setLocalizing(true);
    try {
      const res = await fetch("/api/ai/ideate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "localize-article",
          targetLanguage,
          provider: {
            id: currentProvider.id,
            protocol: currentProvider.protocol,
            apiKey: currentProvider.apiKey,
            baseUrl: currentProvider.baseUrl,
            model: currentProvider.model,
          },
          voiceRules: author.voiceRules,
          articlePayload: {
            activeTitle: project.activeTitle,
            intro: project.intro,
            sections: project.sections.map((s) => ({
              heading: s.heading,
              content: s.content,
              imageCaption: s.imageCaption,
            })),
            cta: project.cta,
          },
        }),
      });
      const data = (await res.json()) as {
        localized?: GeneratedDraftPayload;
        error?: string;
      };
      if (!res.ok || !data.localized) {
        setLocalizeNotice(data.error || "跨区转换失败");
        return;
      }
      applyGeneratedDraft(data.localized);
      setStep(4);
      setLocalizeNotice(
        `已完成 AI 跨区地道转换（${
          targetLanguage === "en"
            ? "英文区"
            : targetLanguage === "zh-TW"
            ? "港台繁体"
            : "简体中文"
        }）`
      );
    } finally {
      setLocalizing(false);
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

  const handleCopyAndOpenXArticles = async () => {
    try {
      await navigator.clipboard.writeText(xBody);
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    } catch {
      // continue opening X
    }
    window.open("https://x.com/compose/articles", "_blank", "noopener,noreferrer");
  };

  const handleExportLocalAssetPack = async () => {
    setPacking(true);
    setPackResult(null);
    try {
      const res = await fetch("/api/tools/export-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: project.activeTitle,
          bodyText: xBody,
          firstReplyLinks: project.firstReplyLinks ?? [],
          coverDataUrl: project.cover.dataUrl,
          sectionImages: attachedImages,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        exportDir?: string;
        savedFiles?: string[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setPackResult({ error: data.error || "导出本地发稿包失败" });
        return;
      }
      setPackResult({ dir: data.exportDir, files: data.savedFiles });
    } catch {
      setPackResult({ error: "导出本地发稿包请求失败" });
    } finally {
      setPacking(false);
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

      {/* Cross-Region Script & Language Conversion */}
      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-indigo-600" />
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">
                面向不同区用户：简 / 繁 / 英文一键转换
              </h3>
              <p className="text-xs text-zinc-500">
                简繁切换毫秒级离线完成 也可调用 AI 做地道英文区或港台用语改写
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                convertProjectScript("zh-CN");
                setLocalizeNotice("全文与封面文字已即时转为简体中文");
              }}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              即时转简体
            </button>
            <button
              type="button"
              onClick={() => {
                convertProjectScript("zh-TW");
                setLocalizeNotice("全文与封面文字已即时转为繁体中文");
              }}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              即时转繁体
            </button>
            <button
              type="button"
              disabled={localizing}
              onClick={() => void handleAiLocalize("zh-TW")}
              className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
            >
              AI 港台繁体润色
            </button>
            <button
              type="button"
              disabled={localizing}
              onClick={() => void handleAiLocalize("en")}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              {localizing && <Loader2 className="h-3 w-3 animate-spin" />}
              AI 地道转英文区
            </button>
          </div>
        </div>

        {localizeNotice && (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700">
            {localizeNotice}
          </div>
        )}
      </section>

      {/* One-Click Go to X Articles + Local Image Pack (Solves X image paste limitation) */}
      <section className="space-y-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-5">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            一键去 X 平台写文章（解决 X 长文图片必须本地上传）
          </h3>
          <p className="mt-1 text-xs text-zinc-600">
            先点「生成本地图片发稿包」把 5:2 封面和全部脱敏截图按 00 01 02 编号存进本机文件夹，再点「复制正文并去 X 写文章」粘贴正文、按编号直接拖图上传。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleExportLocalAssetPack()}
            disabled={packing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-60"
          >
            {packing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FolderDown className="h-3.5 w-3.5" />
            )}
            生成本地图片发稿包（{attachedImages.length + (project.cover.dataUrl ? 1 : 0)} 张图）
          </button>

          <button
            type="button"
            onClick={() => void handleCopyAndOpenXArticles()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            复制正文并去 X 写文章
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>

        {packResult?.dir && (
          <div className="space-y-1 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs text-emerald-900">
            <div className="font-medium">
              已导出本地发稿包（共 {packResult.files?.length ?? 0} 个文件）：
            </div>
            <div className="break-all font-mono text-[11px] text-zinc-600">
              {packResult.dir}
            </div>
            <div className="text-[11px] text-zinc-500">
              包含：{packResult.files?.join("  ")}
            </div>
          </div>
        )}

        {packResult?.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
            {packResult.error}
          </div>
        )}
      </section>

      {/* Other Export actions */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium text-zinc-900">快捷复制与 Word 归档</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            主帖与首评链接分离复制 同时支持导出标准 .docx
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyXBody}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            {copiedBody ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                已复制主帖
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                仅复制主帖正文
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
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
