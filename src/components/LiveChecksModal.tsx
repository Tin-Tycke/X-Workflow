"use client";

import { useState } from "react";
import {
  Activity,
  ArrowRight,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import {
  useWatchlistStore,
  type WatchPageItem,
} from "@/store/useWatchlistStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface LiveChecksModalProps {
  open: boolean;
  onClose: () => void;
}

export function LiveChecksModal({ open, onClose }: LiveChecksModalProps) {
  const { items, addWatchItem, removeWatchItem, updateWatchResult } =
    useWatchlistStore();
  const { pickHotTopic, setStep } = useWorkflowStore();

  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [keyword, setKeyword] = useState("");
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);

  if (!open) return null;

  const checkOne = async (item: WatchPageItem) => {
    setCheckingId(item.id);
    try {
      const res = await fetch("/api/tools/live-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: item.url,
          keyword: item.keyword,
          previousHash: item.lastHash,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        status?: number;
        title?: string;
        hash?: string;
        changed?: boolean;
        keywordFound?: boolean;
        snippet?: string;
        checkedAt?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        updateWatchResult(item.id, {
          state: "error",
          lastStatus: data.status,
          lastCheckedAt: data.checkedAt || new Date().toISOString(),
          error: data.error || `HTTP ${data.status ?? "错误"}`,
        });
        return;
      }
      updateWatchResult(item.id, {
        state: data.changed ? "changed" : "unchanged",
        lastStatus: data.status,
        lastTitle: data.title,
        lastHash: data.hash,
        lastSnippet: data.snippet,
        keywordFound: data.keywordFound,
        lastCheckedAt: data.checkedAt,
        error: undefined,
      });
    } catch {
      updateWatchResult(item.id, {
        state: "error",
        lastCheckedAt: new Date().toISOString(),
        error: "巡检请求失败",
      });
    } finally {
      setCheckingId(null);
    }
  };

  const handleCheckAll = async () => {
    setCheckingAll(true);
    try {
      for (const item of items) {
        await checkOne(item);
      }
    } finally {
      setCheckingAll(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    addWatchItem(label, url, keyword);
    setLabel("");
    setUrl("");
    setKeyword("");
  };

  const handleTurnIntoTopic = (item: WatchPageItem) => {
    pickHotTopic({
      id: `watch-topic-${item.id}`,
      title: `${item.label} 页面动态监测`,
      zhSummary: item.lastSnippet || `巡检监测到 ${item.url} 状态更新`,
      summary: item.lastSnippet || `巡检监测到 ${item.url} 状态更新`,
      recommendScore: item.state === "changed" ? 95 : 85,
      tag: "页面巡检",
      source: item.label,
      channel: "chinese",
      url: item.url,
      heat: item.state === "changed" ? "推荐 95" : "推荐 85",
    });
    setStep(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="页面巡检 live_page_checks"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                页面巡检（live_page_checks）
              </h2>
              <p className="text-xs text-zinc-500">
                盯价格 盯榜单 盯官方发布页变化 检测到变动可直接转选题
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCheckAll()}
              disabled={checkingAll || items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              {checkingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              一键巡检全部
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭页面巡检"
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Add URL form */}
          <form
            onSubmit={handleAdd}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 sm:grid-cols-12"
          >
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="名称（如 OpenAI 定价）"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none sm:col-span-3"
            />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="监控网址 https://..."
              required
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none sm:col-span-5"
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="盯关键词（可选）"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none sm:col-span-2"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              添加监控
            </button>
          </form>

          {/* Watch list */}
          <div className="space-y-2.5">
            {items.map((item) => {
              const isBusy = checkingId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-zinc-900">
                          {item.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            item.state === "changed"
                              ? "bg-amber-100 text-amber-800"
                              : item.state === "unchanged"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.state === "error"
                              ? "bg-red-50 text-red-700"
                              : "bg-zinc-100 text-zinc-500"
                          }`}
                        >
                          {item.state === "changed"
                            ? "页面有变化"
                            : item.state === "unchanged"
                            ? "正常 无变化"
                            : item.state === "error"
                            ? "巡检异常"
                            : "待巡检"}
                        </span>
                        {item.keyword && (
                          <span className="text-[11px] text-zinc-400">
                            关键词 {item.keyword}
                            {item.keywordFound !== undefined
                              ? item.keywordFound
                                ? " 已命中"
                                : " 未命中"
                              : ""}
                          </span>
                        )}
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-indigo-600"
                      >
                        <span className="truncate">{item.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                      {item.error && (
                        <p className="text-xs text-red-600">{item.error}</p>
                      )}
                      {item.lastSnippet && !item.error && (
                        <p className="line-clamp-2 text-xs text-zinc-500">
                          {item.lastSnippet}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void checkOne(item)}
                        disabled={isBusy}
                        className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
                      >
                        {isBusy ? "检查中..." : "巡检"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTurnIntoTopic(item)}
                        className="inline-flex items-center gap-0.5 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        转选题
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWatchItem(item.id)}
                        aria-label={`删除监控 ${item.label}`}
                        className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
