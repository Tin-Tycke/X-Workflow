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
  const [picked, setPicked] = useState<HotTopic | null>(null);
  const [refined, setRefined] = useState("");
  const [custom, setCustom] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTargetAudience("en");
    let cancelled = false;
    fetch("/api/trends?channel=english")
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
  }, [setTargetAudience]);

  const recommended = topics[0];
  const refinements = picked
    ? buildTopicRefinements(picked.title, picked.zhSummary)
    : [];

  const writeTopic = async (title: string) => {
    const q = title.trim();
    if (!q) return;
    setBusy(true);
    setNotice(null);
    setTargetAudience(project.targetAudience ?? "en");
    setSearchQuery(q);
    beginArticleFromTopic(q, { requestWebPaste: !isApiReady });
    const gathered = await gatherPublicIntel(q);
    if (gathered.items.length > 0) setIntelItems(gathered.items);
    setNotice(gathered.notice);
    if (!isApiReady) {
      const latest = useWorkflowStore.getState().project;
      try {
        await navigator.clipboard.writeText(
          buildDraftPrompt({ project: latest, author })
        );
      } catch {
        setNotice(`${gathered.notice} Prompt 在成稿页可以直接复制。`);
      }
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
          先看推荐，再把题目收束成一句。定稿后一次生成英文长文，不用先搜热点、选方向、选形态。
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {TARGET_AUDIENCES.map((aud) => {
          const active = (project.targetAudience ?? "en") === aud.id;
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

      {!picked && (
        <div className="space-y-3">
          {topics.slice(0, 6).map((topic, index) => (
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
                <span>推荐 {topic.recommendScore}</span>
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
            题目定了，生成英文长文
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
