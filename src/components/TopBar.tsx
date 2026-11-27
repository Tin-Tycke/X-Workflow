"use client";

import { RotateCcw, Settings } from "lucide-react";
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
    <header className="sticky top-0 z-30 border-b border-zinc-900 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            X-Workflow
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetToSample}
            title="恢复示例文章"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">示例</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                collabMode === "web"
                  ? "bg-emerald-400"
                  : isApiReady
                  ? "bg-indigo-400"
                  : "bg-amber-400"
              }`}
            />
            <span>
              {currentProvider.shortName} ·{" "}
              {collabMode === "api" ? "API" : "网页版"}
            </span>
            <Settings className="h-3.5 w-3.5 text-zinc-500" />
          </button>
        </div>
      </div>
    </header>
  );
}
