"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Flame,
  Loader2,
  Plus,
  Radar,
  Search,
} from "lucide-react";
import {
  QUICK_HOTSPOT_TAGS,
  buildIntelPrompt,
  getDefaultHotTopics,
} from "@/lib/research";
import { CONTENT_MODES, getContentModeMeta } from "@/lib/templates";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { HotTopic, IntelItem } from "@/types/workflow";

interface StepTopicProps {
  onOpenSettings: () => void;
}

export function StepTopic({ onOpenSettings }: StepTopicProps) {
  const {
    project,
    setTopicStage,
    setSearchQuery,
    setHotTopics,
    pickHotTopic,
    pickAngle,
    pickFormat,
    setIntelItems,
    toggleIntelItem,
    addManualIntel,
    setActiveTitle,
    commitIntelAndStartDraft,
  } = useWorkflowStore();

  const { activeProvider, providers } = useSettingsStore();
  const currentProvider = providers[activeProvider];

  const [searching, setSearching] = useState(false);
  const [customAngle, setCustomAngle] = useState("");
  const [collecting, setCollecting] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualSnippet, setManualSnippet] = useState("");
  const [manualUrl, setManualUrl] = useState("");

  const stage = project.topicStage ?? "search";
  const hotTopics =
    project.hotTopics && project.hotTopics.length > 0
      ? project.hotTopics
      : getDefaultHotTopics();

  const handleSearchTrends = async (queryOverride?: string) => {
    const q = (queryOverride ?? project.searchQuery).trim();
    if (queryOverride !== undefined) {
      setSearchQuery(q);
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/trends?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { topics?: HotTopic[] };
        if (data.topics && data.topics.length > 0) {
          setHotTopics(data.topics);
          return;
        }
      }
      setHotTopics(getDefaultHotTopics(q));
    } catch {
      setHotTopics(getDefaultHotTopics(q));
    } finally {
      setSearching(false);
    }
  };

  const handleCollectIntel = async () => {
    setCollecting(true);
    const query =
      project.searchQuery.trim() ||
      project.selectedHotTopic?.tag ||
      project.activeTitle ||
      project.topicKeyword;
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          topic: project.activeTitle || project.selectedHotTopic?.title,
          angle: project.selectedAngle,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: IntelItem[] };
        if (data.items) {
          setIntelItems(data.items);
        }
      }
    } finally {
      setCollecting(false);
    }
  };

  const handleCopyIntelPrompt = async () => {
    const prompt = buildIntelPrompt({
      topic:
        project.activeTitle ||
        project.selectedHotTopic?.title ||
        project.topicKeyword,
      angle: project.selectedAngle || project.angleInput,
      mode: project.mode,
      providerName: currentProvider.name,
    });
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const handleAddManual = () => {
    if (!manualSnippet.trim() && !manualTitle.trim()) return;
    addManualIntel(manualTitle, manualSnippet, manualUrl);
    setManualTitle("");
    setManualSnippet("");
    setManualUrl("");
    setShowManualAdd(false);
  };

  const selectedIntelCount = (project.intelItems ?? []).filter(
    (i) => i.selected
  ).length;

  return (
    <div className="space-y-8">
      {/* Breadcrumb trail for progressive narrowing */}
      {stage !== "search" && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
          <button
            type="button"
            onClick={() => setTopicStage("search")}
            className="rounded-md px-2 py-1 transition hover:bg-zinc-900 hover:text-zinc-100"
          >
            热点
            {project.selectedHotTopic
              ? `：${project.selectedHotTopic.title.slice(0, 16)}${
                  project.selectedHotTopic.title.length > 16 ? "…" : ""
                }`
              : ""}
          </button>

          {(stage === "angle" || stage === "format" || stage === "research") && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-600" />
              <button
                type="button"
                onClick={() => setTopicStage("angle")}
                className={`rounded-md px-2 py-1 transition ${
                  stage === "angle"
                    ? "bg-zinc-900 text-zinc-100"
                    : "hover:bg-zinc-900 hover:text-zinc-100"
                }`}
              >
                方向{project.selectedAngle ? `：${project.selectedAngle}` : ""}
              </button>
            </>
          )}

          {(stage === "format" || stage === "research") && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-600" />
              <button
                type="button"
                onClick={() => setTopicStage("format")}
                className={`rounded-md px-2 py-1 transition ${
                  stage === "format"
                    ? "bg-zinc-900 text-zinc-100"
                    : "hover:bg-zinc-900 hover:text-zinc-100"
                }`}
              >
                形态
                {stage === "research"
                  ? `：${getContentModeMeta(project.mode).name.split("（")[0]}`
                  : ""}
              </button>
            </>
          )}

          {stage === "research" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-600" />
              <span className="rounded-md bg-indigo-500/15 px-2 py-1 text-indigo-300">
                收集消息
              </span>
            </>
          )}
        </div>
      )}

      {/* STAGE 1A: Search Hotspots */}
      {stage === "search" && (
        <div className="space-y-8 pt-2">
          <div className="space-y-2 text-center">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-100">
              今天想抓什么热点？
            </h2>
            <p className="text-xs text-zinc-500">
              先搜一个热点主题，再逐步细分方向、确定内容形态，最后大范围收集消息
            </p>
          </div>

          {/* Search bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearchTrends();
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={project.searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="输入关键词搜热点（如 AI Agent、Cursor、DeepSeek、开源工具）..."
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/60 py-3.5 pl-11 pr-28 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-indigo-500/70 focus:bg-zinc-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching}
              className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-medium text-zinc-950 transition hover:bg-white disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Flame className="h-3.5 w-3.5" />
              )}
              搜热点
            </button>
          </form>

          {/* Quick domain tags */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_HOTSPOT_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => void handleSearchTrends(tag)}
                className="rounded-full border border-zinc-800/80 px-3 py-1 text-xs text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-200"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Hot topics list */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>挑选一个主题进入细分</span>
              <button
                type="button"
                onClick={onOpenSettings}
                className="transition hover:text-zinc-300"
              >
                当前 AI：{currentProvider.shortName}
              </button>
            </div>

            <div className="space-y-2.5">
              {hotTopics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => pickHotTopic(topic)}
                  className="group flex w-full items-start justify-between gap-4 rounded-xl border border-zinc-800/70 bg-zinc-900/30 p-4 text-left transition hover:border-indigo-500/50 hover:bg-zinc-900/80"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-zinc-100 group-hover:text-white">
                        {topic.title}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-500">
                      {topic.summary}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="rounded-full bg-zinc-800/90 px-2 py-0.5 text-[10px] text-zinc-400">
                      {topic.heat || topic.source}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-indigo-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STAGE 1B: Choose Angle */}
      {stage === "angle" && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-zinc-100">
              你想从什么方向切入？
            </h2>
            <p className="text-xs text-zinc-500">
              已选主题：{project.selectedHotTopic?.title || project.topicKeyword}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(project.angleOptions ?? []).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => pickAngle(opt.title)}
                className="group rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-4 text-left transition hover:border-indigo-500/60 hover:bg-zinc-900/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-100">
                    {opt.title}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-indigo-400" />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                  {opt.description}
                </p>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customAngle.trim()) {
                pickAngle(customAngle.trim());
                setCustomAngle("");
              }
            }}
            className="flex gap-2 pt-2"
          >
            <input
              type="text"
              value={customAngle}
              onChange={(e) => setCustomAngle(e.target.value)}
              placeholder="或者输入你自己的切入方向..."
              className="flex-1 rounded-xl border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customAngle.trim()}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
            >
              确定方向
            </button>
          </form>
        </div>
      )}

      {/* STAGE 1C: Choose Content Format */}
      {stage === "format" && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-zinc-100">
              打算做成什么内容形态？
            </h2>
            <p className="text-xs text-zinc-500">
              选定形态后会自动匹配章节结构，并进入大范围情报搜集
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CONTENT_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => pickFormat(mode.id)}
                className="group rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-4 text-left transition hover:border-indigo-500/60 hover:bg-zinc-900/80"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-zinc-100">
                    {mode.name}
                  </span>
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                    {mode.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                  {mode.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STAGE 1D: Locked Topic + Wide-range Intel Collection */}
      {stage === "research" && (
        <div className="space-y-8">
          {/* Locked final topic */}
          <div className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">
                已锁定主题（可直接微调标题）
              </span>
              <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] text-indigo-300">
                {getContentModeMeta(project.mode).name} ·{" "}
                {project.selectedAngle || "自定义方向"}
              </span>
            </div>
            <input
              type="text"
              value={project.activeTitle}
              onChange={(e) => setActiveTitle(e.target.value)}
              className="w-full bg-transparent text-base font-semibold text-zinc-100 focus:outline-none"
            />
          </div>

          {/* Wide-range intel collection actions */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">
                  大范围收集消息
                </h2>
                <p className="text-xs text-zinc-500">
                  自动聚合 Hacker News / GitHub / Reddit 公开讨论，或复制 Prompt 去{" "}
                  {currentProvider.shortName} 深度搜集后补充
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCollectIntel()}
                  disabled={collecting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {collecting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Radar className="h-3.5 w-3.5" />
                  )}
                  {collecting ? "全网搜集中..." : "一键大范围收集消息"}
                </button>

                <button
                  type="button"
                  onClick={handleCopyIntelPrompt}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      已复制 Prompt
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      复制给 {currentProvider.shortName}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualAdd((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 px-3 py-2 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  手动补充
                </button>
              </div>
            </div>

            {/* Manual intel paste box */}
            {showManualAdd && (
              <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="情报标题（如：Grok 搜集要点 / 某大 V 观点）"
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={manualUrl}
                    onChange={(e) => setManualUrl(e.target.value)}
                    placeholder="来源链接（选填）"
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  value={manualSnippet}
                  onChange={(e) => setManualSnippet(e.target.value)}
                  placeholder="粘贴你从 Grok / Gemini / X / 文章里收集到的消息要点..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualAdd(false)}
                    className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManual}
                    className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white"
                  >
                    加入情报库
                  </button>
                </div>
              </div>
            )}

            {/* Intel results list */}
            {(project.intelItems ?? []).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 py-12 text-center text-xs text-zinc-500">
                点击上方「一键大范围收集消息」，从多源社区拉取与该主题相关的最新讨论与项目
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    已勾选 {selectedIntelCount} / {project.intelItems.length}{" "}
                    条情报带入写稿
                  </span>
                  <button
                    type="button"
                    onClick={commitIntelAndStartDraft}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-zinc-950 transition hover:bg-white"
                  >
                    带入情报，开始写稿
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {project.intelItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                      item.selected
                        ? "border-zinc-700/80 bg-zinc-900/50"
                        : "border-zinc-900 bg-zinc-950/40 opacity-55"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => toggleIntelItem(item.id)}
                      aria-label={`选择情报 ${item.title}`}
                      className="mt-1 h-3.5 w-3.5 accent-indigo-500"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {item.source}
                        </span>
                        {item.meta && (
                          <span className="text-[11px] text-zinc-500">
                            {item.meta}
                          </span>
                        )}
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[11px] text-indigo-400 hover:underline"
                          >
                            原文
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-sm font-medium text-zinc-100">
                        {item.title}
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-400">
                        {item.snippet}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
