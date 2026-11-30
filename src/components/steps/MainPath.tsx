"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { gatherPublicIntel, generateLockedDraft } from "@/lib/articleHandoff";
import {
  QUALITY_TEST_TOPIC,
  buildDraftPrompt,
  buildTopicRefinements,
  getDefaultHotTopics,
} from "@/lib/research";
import type { HotSourceItem } from "@/lib/hotSources";
import { TARGET_AUDIENCES } from "@/lib/scriptConvert";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { HotTopic } from "@/types/workflow";
import { validateProviderConfig } from "@/lib/providers";

export function MainPath() {
  const {
    project,
    setTargetAudience,
    setSearchQuery,
    beginArticleFromTopic,
    setIntelItems,
    setWebPasteRequested,
  } = useWorkflowStore();
  const { collabMode, activeProvider, providers, author } = useSettingsStore();
  const isApiReady =
    collabMode === "api" && validateProviderConfig(providers[activeProvider]).valid;

  const [topics, setTopics] = useState<HotTopic[]>(() => getDefaultHotTopics());
  const [hotItems, setHotItems] = useState<HotSourceItem[]>([]);
  const [picked, setPicked] = useState<HotTopic | null>(null);
  const [refined, setRefined] = useState("");
  const [custom, setCustom] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const audience = project.targetAudience ?? "zh-CN";

  useEffect(() => {
    let cancelled = false;
    const channel = audience === "en" ? "english" : "chinese";
    fetch("/api/hot-sources")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: HotSourceItem[] } | null) => {
        if (cancelled || !data?.items?.length) return;
        setHotItems(data.items.slice(0, 12));
      })
      .catch(() => {
        // recommendations still come from the local list
      });
    fetch(`/api/trends?channel=${channel}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { topics?: HotTopic[] } | null) => {
        if (cancelled || !data?.topics?.length) return;
        setTopics(data.topics);
      })
      .catch(() => {
        // defaults stay on screen
      });
    return () => {
      cancelled = true;
    };
  }, [audience]);

  const recommended = topics[0];
  const refinements = picked
    ? buildTopicRefinements(picked.title, picked.zhSummary)
    : [];

  const writeTopic = async (title: string) => {
    const q = title.trim();
    if (!q) return;
    setBusy(true);
    setNotice(null);
    setTargetAudience(project.targetAudience ?? "zh-CN");
    setSearchQuery(q);
    beginArticleFromTopic(q, { requestWebPaste: !isApiReady });
    const gathered = await gatherPublicIntel(q);
    if (gathered.items.length > 0) setIntelItems(gathered.items);
    setNotice(gathered.notice);
    if (!isApiReady) {
      setNotice(
        gathered.notice
          ? `${gathered.notice} 成稿页可以复制 Prompt，不会在这一步自动写入剪贴板。`
          : "成稿页可以复制 Prompt，不会在这一步自动写入剪贴板。"
      );
      setBusy(false);
      return;
    }
    const result = await generateLockedDraft();
    if (!result.ok) {
      setNotice(result.error || "生成失败，可以改为网页版粘贴。");
      setWebPasteRequested(true);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
          系统建议先写这篇
        </h2>
        <p className="text-xs text-zinc-500">
          先看推荐，再把题目收束成一句。中文区和英文区都在这里一次写成 X 长文。
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {TARGET_AUDIENCES.map((aud) => {
          const active = (project.targetAudience ?? "zh-CN") === aud.id;
          return (
            <button
              key={aud.id}
              type="button"
              onClick={() => setTargetAudience(aud.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                active ? "bg-indigo-600 text-white" : "border border-zinc-200 text-zinc-600"
              }`}
            >
              {aud.label}
            </button>
          );
        })}
      </div>

      {audience === "en" ? (
        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-700">English shortcut tags</div>
          <div className="flex flex-wrap gap-1.5">
            {[
              "Where a Lean proof stops being understanding",
              "Whether superintelligence is here",
              "An agent prompt you can paste",
              "When an agent design looks hungry",
              "A diagram is not the theorem",
            ].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setCustom(tag)}
                className="rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] text-zinc-700"
              >
                {tag}
              </button>
            ))}
            <span
              title="Follow only if a high-engagement English longform exists"
              className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-800"
            >
              Huang return rally (caution, not a news brief)
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-xs text-zinc-500">中文区快捷标签（写成 X 长文，热度来自中文平台）</div>
          <div className="flex flex-wrap gap-1.5">
            {["神舟返回与出舱细节", "黎曼猜想人类能否读懂", "A股融资保证金下调"].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setCustom(tag)}
                className="rounded-full border border-dashed border-zinc-300 px-2.5 py-1 text-[11px] text-zinc-500"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {hotItems.length > 0 && !picked && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-700">刚拉到的热榜（已裁成短字段）</div>
          {hotItems
            .filter((item) =>
              audience === "en"
                ? item.source === "Hacker News" || item.source === "Google News 英文"
                : item.source === "微博热搜" ||
                  item.source === "百度热搜" ||
                  item.source === "知乎热榜" ||
                  item.source === "Google News 中文"
            )
            .slice(0, 5)
            .map((item) => (
            <button
              key={`${item.source}-${item.title}`}
              type="button"
              onClick={() => {
                setPicked({
                  id: item.url || item.title,
                  title: item.title,
                  zhSummary: item.tag || item.source,
                  summary: item.source,
                  recommendScore: 0,
                  tag: item.tag || item.source,
                  source: item.source,
                  channel: "chinese",
                  url: item.url,
                });
                setRefined(item.title);
              }}
              className="block w-full rounded-lg border border-zinc-100 px-3 py-2 text-left text-xs"
            >
              <span className="text-zinc-400">{item.source}</span> {item.title}
            </button>
          ))}
        </div>
      )}

      {!picked && (
        <div className="space-y-3">
          {topics
            .filter((topic) =>
              audience === "en" ? topic.channel !== "chinese" : topic.channel === "chinese"
            )
            .slice(0, 6)
            .map((topic, index) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => {
                setPicked(topic);
                setRefined(topic.title);
              }}
              className="block w-full rounded-xl border border-zinc-200 p-4 text-left hover:border-indigo-300"
            >
              <div className="mb-1 flex items-center gap-2 text-[11px] text-zinc-500">
                {index === 0 && (
                  <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-medium text-white">
                    建议先写
                  </span>
                )}
                <span>{topic.offline || topic.heat === "示例" ? "示例" : topic.source}</span>
              </div>
              <div className="text-sm font-semibold text-zinc-900">{topic.title}</div>
              {topic.zhSummary && (
                <p className="mt-1 text-xs text-zinc-500">{topic.zhSummary}</p>
              )}
            </button>
          ))}
        </div>
      )}

      {picked && (
        <div className="space-y-3">
          <div className="text-sm font-medium text-zinc-900">把题目收束成一句</div>
          {refinements.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRefined(option)}
              className={`block w-full rounded-xl border p-3 text-left text-sm ${
                refined === option
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-zinc-200"
              }`}
            >
              {option}
            </button>
          ))}
          <input
            value={refined}
            onChange={(event) => setRefined(event.target.value)}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={!refined.trim() || busy}
            onClick={() => void writeTopic(refined)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {audience === "en" ? "题目定了，生成英文长文" : "题目定了，生成中文长文"}
          </button>
        </div>
      )}

      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          void writeTopic(custom);
        }}
      >
        <input
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          placeholder="自己写一个题目，或点上面的推荐"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!custom.trim() || busy}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
          >
            用这个题目生成
          </button>
          <button
            type="button"
            onClick={() => setCustom(QUALITY_TEST_TOPIC)}
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs text-zinc-600"
          >
            填入质量测试题
          </button>
        </div>
      </form>

      {notice && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {notice}
        </p>
      )}
    </div>
  );
}
