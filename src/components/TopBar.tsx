"use client";

import { useEffect, useState } from "react";
import { Activity, FolderOpen, RotateCcw, Settings } from "lucide-react";
import { validateProviderConfig } from "@/lib/providers";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWatchlistStore } from "@/store/useWatchlistStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface TopBarProps {
  onOpenSettings: () => void;
  onOpenLiveChecks: () => void;
  onOpenDrafts?: () => void;
}

export function TopBar({
  onOpenSettings,
  onOpenLiveChecks,
  onOpenDrafts,
}: TopBarProps) {
  const { collabMode, activeProvider, providers } = useSettingsStore();
  const resetToSample = useWorkflowStore((s) => s.resetToSample);
  const draftsCount = useWorkflowStore((s) => s.drafts.length);
  const watchItems = useWatchlistStore((s) => s.items);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!confirmingReset) return;
    const timer = setTimeout(() => setConfirmingReset(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmingReset]);

  const currentProvider = providers[activeProvider];
  const isApiReady = validateProviderConfig(currentProvider).valid;
  const hasWatchChanges = watchItems.some((i) => i.state === "changed");

  const handleConfirmReset = () => {
    resetToSample();
    setConfirmingReset(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
          <span className="text-sm font-semibold tracking-tight text-zinc-900">
            X-Workflow
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onOpenDrafts && (
            <button
              type="button"
              onClick={onOpenDrafts}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50"
            >
              <FolderOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span>草稿箱</span>
              {draftsCount > 0 && (
                <span className="rounded-full bg-indigo-50 px-1.5 text-[10px] font-semibold text-indigo-700">
                  {draftsCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLiveChecks}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50"
          >
            <Activity className="h-3.5 w-3.5 text-emerald-600" />
            <span>页面巡检</span>
            {hasWatchChanges && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            )}
          </button>

          {confirmingReset ? (
            <div className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs">
              <span className="text-red-700">清空当前稿？</span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded bg-red-600 px-2 py-0.5 font-medium text-white transition hover:bg-red-700"
              >
                确认
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded px-1.5 py-0.5 text-zinc-600 transition hover:bg-red-100"
              >
                取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              title="重置为初始状态"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重置</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                collabMode === "web"
                  ? "bg-emerald-500"
                  : isApiReady
                  ? "bg-indigo-600"
                  : "bg-amber-500"
              }`}
            />
            <span>
              {currentProvider.shortName}{" "}
              {collabMode === "api" ? "API" : "网页版"}
            </span>
            <Settings className="h-3.5 w-3.5 text-zinc-400" />
          </button>
        </div>
      </div>
    </header>
  );
}
