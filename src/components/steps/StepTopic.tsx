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
  Sparkles,
} from "lucide-react";
import { validateProviderConfig } from "@/lib/providers";
import {
  QUICK_HOTSPOT_TAGS,
  buildDraftPrompt,
  buildIntelPrompt,
  getDefaultHotTopics,
  type GeneratedDraftPayload,
} from "@/lib/research";
import {
  CURATED_SOURCES,
  SOURCE_CATEGORIES,
  getSourcesByCategory,
  type SourceCategory,
} from "@/lib/sources";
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
    applyGeneratedDraft,
  } = useWorkflowStore();

  const { collabMode, activeProvider, providers, author } = useSettingsStore();
  const currentProvider = providers[activeProvider];
  const isApiReady =
    collabMode === "api" && validateProviderConfig(currentProvider).valid;

  const [activeCategory, setActiveCategory] = useState<SourceCategory | "all">(
    "all"
  );
  const [searching, setSearching] = useState(false);
  const [customAngle, setCustomAngle] = useState("");
  const [collecting, setCollecting] = useState(false);
  const [grokSearching, setGrokSearching] = useState(false);
  const [grokNotice, setGrokNotice] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualSnippet, setManualSnippet] = useState("");
  const [manualUrl, setManualUrl] = useState("");

  const stage = project.topicStage ?? "search";
  const allTopics =
    project.hotTopics && project.hotTopics.length > 0
      ? project.hotTopics
      : getDefaultHotTopics();

  const visibleTopics =
    activeCategory === "all"
      ? allTopics
      : allTopics.filter((t) => !t.category || t.category === activeCategory);

  const handleSearchTrends = async (
    queryOverride?: string,
    categoryOverride?: SourceCategory | "all"
  ) => {
    const q = (queryOverride ?? project.searchQuery).trim();
    const cat = categoryOverride ?? activeCategory;
    if (queryOverride !== undefined) {
      setSearchQuery(q);
    }
    if (categoryOverride !== undefined) {
      setActiveCategory(cat);
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/trends?q=${encodeURIComponent(q)}&category=${encodeURIComponent(
          cat
        )}`
      );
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
      project.selectedHotTopic?.title ||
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

  const handleGrokXSearch = async () => {
    setGrokSearching(true);
    setGrokNotice(null);
    const grokCfg = providers.grok;
    const query =
      project.searchQuery.trim() ||
      project.selectedHotTopic?.title ||
      project.activeTitle ||
      project.topicKeyword;
    try {
      const res = await fetch("/api/tools/grok-x-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          apiKey: grokCfg.apiKey,
          baseUrl: grokCfg.baseUrl,
          model: grokCfg.model,
        }),
      });
      const data = (await res.json()) as {
        mode?: string;
        items?: IntelItem[];
        prompt?: string;
        error?: string;
      };
      if (data.mode === "api" && data.items && data.items.length > 0) {
        setIntelItems([...data.items, ...(project.intelItems ?? [])]);
        setGrokNotice(`Grok X 扒料完成 已新增 ${data.items.length} 条 X 实时线索`);
      } else if (data.prompt) {
        try {
          await navigator.clipboard.writeText(data.prompt);
          setGrokNotice(
            "未配置 Grok API Key 已自动复制 X 扒料指令 粘贴到 grok.com 即可 扒完点「手动补充」贴回"
          );
        } catch {
          setGrokNotice("未配置 Grok API Key 请在右上角设置填写 Grok Key 或去 grok.com 检索");
        }
      } else if (data.error) {
        setGrokNotice(data.error);
      }
    } finally {
      setGrokSearching(false);
    }
  };

  const handleGenerateFullArticle = async () => {
    setGenError(null);
    if (!isApiReady) {
      commitIntelAndStartDraft();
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
        setGenError(data.error || "AI 生成失败，请检查 API 配置");
        return;
      }
      applyGeneratedDraft(data.draft);
    } catch {
      setGenError("网络请求失败，请检查网络或 API Base URL");
    } finally {
      setGenerating(false);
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
      {/* Breadcrumb trail */}
      {stage !== "search" && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
          <button
            type="button"
            onClick={() => setTopicStage("search")}
            className="rounded-md px-2 py-1 transition hover:bg-zinc-100 hover:text-zinc-900"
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
              <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
              <button
                type="button"
                onClick={() => setTopicStage("angle")}
                className={`rounded-md px-2 py-1 transition ${
                  stage === "angle"
                    ? "bg-zinc-100 font-medium text-zinc-900"
                    : "hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                方向：{project.selectedAngle || "AI 自动决定"}
              </button>
            </>
          )}

          {(stage === "format" || stage === "research") && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
              <button
                type="button"
                onClick={() => setTopicStage("format")}
                className={`rounded-md px-2 py-1 transition ${
                  stage === "format"
                    ? "bg-zinc-100 font-medium text-zinc-900"
                    : "hover:bg-zinc-100 hover:text-zinc-900"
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
              <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
              <span className="rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-700">
                收集消息
              </span>
            </>
          )}
        </div>
      )}

      {/* STAGE 1A: Search Hotspots */}
      {stage === "search" && (
        <div className="space-y-6 pt-2">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
              今天想抓什么热点？
            </h2>
            <p className="text-xs text-zinc-500">
              聚合 {CURATED_SOURCES.length} 个核实信源（快讯媒体 官方实验室 榜单 通讯聚合 中文区 BetterOPC）
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearchTrends();
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={project.searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜热点或拉取最新一手新闻（OpenAI Anthropic DeepMind 开源 商业...）"
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50/70 py-3.5 pl-11 pr-28 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-xs transition focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching}
              className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Flame className="h-3.5 w-3.5" />
              )}
              拉取热点
            </button>
          </form>

          {/* Quick keyword tags */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {QUICK_HOTSPOT_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => void handleSearchTrends(tag)}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Source Category Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div className="flex flex-wrap gap-1.5">
              {SOURCE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => void handleSearchTrends(undefined, cat.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    activeCategory === cat.id
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs text-zinc-400 transition hover:text-zinc-900"
            >
              AI {currentProvider.shortName} 口吻规则
            </button>
          </div>

          {/* Hot topics list (richer density, clean spacing) */}
          <div className="space-y-2.5">
            {visibleTopics.map((topic) => (
              <div
                key={topic.id}
                className="group flex items-start justify-between gap-4 rounded-xl border border-zinc-200/80 bg-white p-4 transition hover:border-indigo-300 hover:bg-indigo-50/25"
              >
                <button
                  type="button"
                  onClick={() => pickHotTopic(topic)}
                  className="flex-1 space-y-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                      {topic.source}
                    </span>
                    <span className="text-sm font-medium text-zinc-900 group-hover:text-indigo-950">
                      {topic.title}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-500">
                    {topic.summary}
                  </p>
                </button>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  {topic.url && (
                    <a
                      href={topic.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-0.5 text-[11px] text-zinc-400 transition hover:text-indigo-600"
                    >
                      出处
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => pickHotTopic(topic)}
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-zinc-500 transition group-hover:text-indigo-600"
                  >
                    选用
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Curated 21-source direct directory */}
          <details className="rounded-xl border border-zinc-200 bg-zinc-50/60 px-4 py-3 text-xs">
            <summary className="cursor-pointer select-none font-medium text-zinc-700">
              一手信源直达清单（{getSourcesByCategory(activeCategory).length} 个 核出处与捡漏用）
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {getSourcesByCategory(activeCategory).map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-2.5 py-2 text-zinc-700 transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <span className="truncate font-medium">{src.name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                </a>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* STAGE 1B: Choose Angle (optional) */}
      {stage === "angle" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-zinc-900">
                你想从什么方向切入？（可选）
              </h2>
              <p className="text-xs text-zinc-500">
                已选主题：{project.selectedHotTopic?.title || project.topicKeyword}
              </p>
            </div>
            <button
              type="button"
              onClick={() => pickAngle("")}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              不写方向，交给 AI 决定
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(project.angleOptions ?? []).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => pickAngle(opt.title)}
                className="group rounded-xl border border-zinc-200 bg-white p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50/30"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-900">
                    {opt.title}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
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
              placeholder="或者简单写一句你想切入的方向..."
              className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customAngle.trim()}
              className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-40"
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
            <h2 className="text-lg font-semibold text-zinc-900">
              打算做成什么内容形态？
            </h2>
            <p className="text-xs text-zinc-500">
              新闻类留白短狠准 方法类写全 选定后进入大范围核查与搜集
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CONTENT_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => pickFormat(mode.id)}
                className="group rounded-xl border border-zinc-200 bg-white p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-zinc-900">
                    {mode.name}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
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
          <div className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-zinc-500">已锁定主题</span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                {getContentModeMeta(project.mode).name}{" "}
                {project.selectedAngle || "AI 自动定方向"}
              </span>
            </div>
            <input
              type="text"
              value={project.activeTitle}
              onChange={(e) => setActiveTitle(e.target.value)}
              className="w-full bg-transparent text-base font-semibold text-zinc-900 focus:outline-none"
            />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  大范围收集消息
                </h2>
                <p className="text-xs text-zinc-500">
                  从官方博客 快讯媒体 Hacker News Reddit GitHub 同步拉取可核实出处
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCollectIntel()}
                  disabled={collecting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
                >
                  {collecting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Radar className="h-3.5 w-3.5" />
                  )}
                  {collecting ? "全网核查中..." : "一键大范围收集消息"}
                </button>

                <button
                  type="button"
                  onClick={() => void handleGrokXSearch()}
                  disabled={grokSearching}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
                >
                  {grokSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  Grok X 扒料
                </button>

                <button
                  type="button"
                  onClick={handleCopyIntelPrompt}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 transition hover:bg-zinc-50"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      已复制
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
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 transition hover:bg-zinc-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  手动补充
                </button>
              </div>
            </div>

            {showManualAdd && (
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="出处标题（如 OpenAI 官方公告 / X 爆料）"
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={manualUrl}
                    onChange={(e) => setManualUrl(e.target.value)}
                    placeholder="原始链接（自动放进首评）"
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  value={manualSnippet}
                  onChange={(e) => setManualSnippet(e.target.value)}
                  placeholder="粘贴你核实过的事实与数字..."
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualAdd(false)}
                    className="rounded-lg px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-900"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManual}
                    className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                  >
                    加入情报库
                  </button>
                </div>
              </div>
            )}

            {grokNotice && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-900">
                <span>{grokNotice}</span>
                <a
                  href="https://grok.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-indigo-700 underline"
                >
                  打开 grok.com
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {genError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                {genError}
              </div>
            )}

            {(project.intelItems ?? []).length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/40 py-10 text-center">
                <p className="text-xs text-zinc-500">
                  先点上方「一键大范围收集消息」核实出处，或直接进入 AI 写稿台
                </p>
                <button
                  type="button"
                  onClick={() => void handleGenerateFullArticle()}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {generating
                    ? "AI 正在按你的口吻写稿..."
                    : isApiReady
                    ? `直接用 ${currentProvider.shortName} AI 按我的口吻生成`
                    : "进入 AI 写稿台"}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                  <span>
                    已勾选 {selectedIntelCount} / {project.intelItems.length}{" "}
                    条核实出处
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleGenerateFullArticle()}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {generating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {generating
                      ? "AI 正在按你的口吻写稿..."
                      : isApiReady
                      ? `带入出处，用 ${currentProvider.shortName} 按我的口吻成稿`
                      : "带入出处，进入 AI 写稿"}
                  </button>
                </div>

                {project.intelItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                      item.selected
                        ? "border-zinc-200 bg-white"
                        : "border-zinc-100 bg-zinc-50/50 opacity-55"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => toggleIntelItem(item.id)}
                      aria-label={`选择情报 ${item.title}`}
                      className="mt-1 h-3.5 w-3.5 accent-indigo-600"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700">
                          {item.meta || item.source}
                        </span>
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[11px] text-indigo-600 hover:underline"
                          >
                            原出处
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-sm font-medium text-zinc-900">
                        {item.title}
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-500">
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
