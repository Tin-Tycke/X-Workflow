"use client";

import { Globe, KeyRound, RotateCcw, Settings, Sparkles } from "lucide-react";
import { validateProviderConfig } from "@/lib/providers";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface TopBarProps {
  onOpenSettings: () => void;
}

export function TopBar({ onOpenSettings }: TopBarProps) {
  const { collabMode, activeProvider, providers } = useSettingsStore();
  const resetToSample = useWorkflowStore((s) => s.resetToSample);

  const currentProvider = providers[activeProvider];
  const isApiReady = validateProviderConfig(currentProvider).valid;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-zinc-100">
                X-Workflow
              </h1>
              <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                v0.1 骨架版
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              X 长文 & 测评文章一站式本地生产工作流
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={resetToSample}
            title="恢复内置示例文章"
            className="hidden items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 hover:text-white sm:inline-flex"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            示例文章
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:border-indigo-500/70 hover:bg-zinc-800"
          >
            {collabMode === "api" ? (
              <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
            ) : (
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span>
              {collabMode === "api" ? "API 模式" : "网页版协同"} ·{" "}
              {currentProvider.shortName}
            </span>
            {collabMode === "api" && (
              <span
                className={`h-2 w-2 rounded-full ${
                  isApiReady ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            )}
            <Settings className="h-3.5 w-3.5 text-zinc-400" />
          </button>
        </div>
      </div>
    </header>
  );
}
