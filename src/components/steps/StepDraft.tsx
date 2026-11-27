"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  Copy,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { validateProviderConfig } from "@/lib/providers";
import {
  buildDraftPrompt,
  parseDraftFromAIResponse,
  type GeneratedDraftPayload,
} from "@/lib/research";
import { checkVoiceViolations, sanitizeVoiceText } from "@/lib/styleRules";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface StepDraftProps {
  onOpenSettings: () => void;
}

export function StepDraft({ onOpenSettings }: StepDraftProps) {
  const {
    project,
    setActiveTitle,
    setIntro,
    setCta,
    addSection,
    updateSection,
    removeSection,
    applyGeneratedDraft,
  } = useWorkflowStore();

  const { collabMode, activeProvider, providers, author } = useSettingsStore();
  const currentProvider = providers[activeProvider];
  const isApiReady =
    collabMode === "api" && validateProviderConfig(currentProvider).valid;

  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedLinks, setCopiedLinks] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const combinedText = [
    project.activeTitle,
    project.intro,
    ...project.sections.map((s) => `${s.heading}\n${s.content}`),
    project.cta,
  ].join("\n");
  const voiceWarnings = checkVoiceViolations(combinedText);

  const handleSanitizeAll = () => {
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

  const handleApiGenerate = async () => {
    setErrorMsg(null);
    if (!isApiReady) {
      setErrorMsg(
        `当前未配置 ${currentProvider.shortName} API Key，请点击右上角设置填写，或点右侧「复制给网页版 AI」生成后粘贴回填。`
      );
      return;
    }
    setGenerating(true);
    try {
      const prompt = buildDraftPrompt({ project, author });
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: {
            id: currentProvider.id,
            protocol: currentProvider.protocol,
            apiKey: currentProvider.apiKey,
            baseUrl: currentProvider.baseUrl,
            model: currentProvider.model,
          },
          prompt,
          voiceRules: author.voiceRules,
        }),
      });
      const data = (await res.json()) as {
        draft?: GeneratedDraftPayload;
        error?: string;
      };
      if (!res.ok || !data.draft) {
        setErrorMsg(data.error || "AI 生成失败，请稍后重试");
        return;
      }
      applyGeneratedDraft(data.draft);
    } catch {
      setErrorMsg("网络请求失败，请检查网络或 API Base URL");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPrompt = async () => {
    const prompt = buildDraftPrompt({ project, author });
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      setShowPasteBox(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const handleParsePasted = () => {
    setErrorMsg(null);
    const parsed = parseDraftFromAIResponse(pasteText);
    if (!parsed) {
      setErrorMsg("粘贴内容为空，请粘贴 AI 生成的 JSON 或 Markdown 文章。");
      return;
    }
    applyGeneratedDraft(parsed);
    setPasteText("");
    setShowPasteBox(false);
  };

  const handleCopyFirstReplyLinks = async () => {
    const links = (project.firstReplyLinks ?? []).join("\n");
    if (!links) return;
    try {
      await navigator.clipboard.writeText(links);
      setCopiedLinks(true);
      setTimeout(() => setCopiedLinks(false), 2000);
    } catch {
      setCopiedLinks(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* AI Writer Action Bar */}
      <section className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900">
              AI 全自动写稿台（已加载你的口吻铁律）
            </div>
            <p className="text-xs text-zinc-500">
              禁止 AI 腔 禁用间隔号 第一人称直接下判断 链接自动收进首评
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleApiGenerate()}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {generating
                ? "AI 正在写稿..."
                : `一键 AI 生成全文（${currentProvider.shortName}）`}
            </button>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              {copiedPrompt ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  已复制 Prompt
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  复制给网页版 AI
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              粘贴回填
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="font-medium text-indigo-700 underline"
            >
              打开 API 设置
            </button>
          </div>
        )}

        {showPasteBox && (
          <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-white p-3.5">
            <div className="text-xs text-zinc-500">
              把 Grok / Gemini / ChatGPT / Muse 网页版生成的结果粘贴到这里，自动去间隔号并拆分全文：
            </div>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="粘贴 AI 生成的 JSON 或 Markdown 全文..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-900"
              >
                收起
              </button>
              <button
                type="button"
                onClick={handleParsePasted}
                className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                解析并填充全文
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Voice Lint Warning Bar */}
      {voiceWarnings.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-0.5">
              {voiceWarnings.map((w, i) => (
                <div key={i}>
                  <span className="font-semibold">{w.rule}：</span>
                  {w.detail}
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSanitizeAll}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-800"
          >
            <Wand2 className="h-3.5 w-3.5" />
            一键去 AI 腔与间隔号
          </button>
        </div>
      )}

      {/* Collected Intel Reference */}
      {project.referenceInput.trim() && (
        <details className="rounded-xl border border-zinc-200 bg-zinc-50/60 px-4 py-3 text-xs text-zinc-600">
          <summary className="cursor-pointer select-none font-medium text-zinc-800">
            已带入的核实出处与参考素材（点击展开 / 收起）
          </summary>
          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap font-sans leading-relaxed text-zinc-600">
            {project.referenceInput}
          </pre>
        </details>
      )}

      {/* Title */}
      <section className="space-y-3">
        <label className="block text-xs text-zinc-500">主标题</label>
        <input
          type="text"
          value={project.activeTitle}
          onChange={(e) => setActiveTitle(e.target.value)}
          placeholder="AI 生成后自动填充..."
          className="w-full border-b border-zinc-200 bg-transparent pb-3 text-xl font-semibold text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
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
                    ? "border-indigo-300 bg-indigo-50 font-medium text-indigo-700"
                    : "border-zinc-200 text-zinc-500 hover:border-zinc-300 hover:text-zinc-800"
                }`}
              >
                备选 {idx + 1}：{title}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Intro */}
      <section className="space-y-2">
        <label htmlFor="article-intro" className="block text-xs text-zinc-500">
          开头钩子（直接戳读者或下判断，不铺垫）
        </label>
        <textarea
          id="article-intro"
          rows={3}
          value={project.intro}
          onChange={(e) => setIntro(e.target.value)}
          placeholder="第一句直接摆判断或内容..."
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-3 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
      </section>

      {/* Sections */}
      <section className="space-y-6 border-t border-zinc-100 pt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-800">
            正文段落（{project.sections.length}）
          </h2>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-700 transition hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5" />
            添加段落
          </button>
        </div>

        <div className="space-y-8">
          {project.sections.map((section, idx) => (
            <div key={section.id} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  0{idx + 1}
                </span>
                <input
                  type="text"
                  value={section.heading}
                  onChange={(e) =>
                    updateSection(section.id, { heading: e.target.value })
                  }
                  placeholder="段落小标题（可留空，避免整齐分点）"
                  className="flex-1 bg-transparent text-sm font-semibold text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  aria-label={`删除章节 ${idx + 1}`}
                  className="rounded p-1 text-zinc-400 transition hover:text-red-500"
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
                placeholder="具体场景举例讲清机制与影响..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-3 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />

              <input
                type="text"
                value={section.imageCaption ?? ""}
                onChange={(e) =>
                  updateSection(section.id, { imageCaption: e.target.value })
                }
                placeholder="真实截图提示（只用真实截图，截不到只给链接）"
                className="w-full bg-transparent px-1 text-xs text-zinc-500 placeholder:text-zinc-400 focus:text-zinc-800 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Conclusion (No CTA / Comment Bait) */}
      <section className="space-y-2 border-t border-zinc-100 pt-8">
        <label htmlFor="article-cta" className="block text-xs text-zinc-500">
          结尾结论收束（不写「我打算」和评论区互动式收尾）
        </label>
        <textarea
          id="article-cta"
          rows={2}
          value={project.cta}
          onChange={(e) => setCta(e.target.value)}
          placeholder="一句冷静有力的结论收束..."
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
      </section>

      {/* First-reply links */}
      {(project.firstReplyLinks ?? []).length > 0 && (
        <section className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-700">
              首评链接（发在第一条回复，不塞正文）
            </span>
            <button
              type="button"
              onClick={handleCopyFirstReplyLinks}
              className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
            >
              {copiedLinks ? "已复制首评链接" : "一键复制首评链接"}
            </button>
          </div>
          <ul className="space-y-1 text-xs text-zinc-500">
            {(project.firstReplyLinks ?? []).map((link, i) => (
              <li key={i} className="truncate">
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-indigo-600 hover:underline"
                >
                  {link}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
