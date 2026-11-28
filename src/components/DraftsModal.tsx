"use client";

import { Copy, FilePlus2, FolderOpen, Save, Trash2, X } from "lucide-react";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { ArticleProject } from "@/types/workflow";

interface DraftsModalProps {
  open: boolean;
  onClose: () => void;
}

function getDraftStats(draft: ArticleProject) {
  const chars = [
    draft.activeTitle,
    draft.intro,
    ...draft.sections.map((s) => `${s.heading}${s.content}`),
    draft.cta,
  ]
    .join("")
    .replace(/\s+/g, "").length;
  const imgCount =
    draft.sections.filter((s) => Boolean(s.imageDataUrl)).length +
    (draft.cover.dataUrl ? 1 : 0);
  return { chars, imgCount };
}

function formatTime(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

export function DraftsModal({ open, onClose }: DraftsModalProps) {
  const {
    project,
    drafts,
    saveCurrentToDrafts,
    switchDraft,
    createNewDraft,
    duplicateDraft,
    deleteDraft,
  } = useWorkflowStore();

  if (!open) return null;

  // Ensure current active project is visible even before manual save
  const hasCurrentInList = drafts.some((d) => d.id === project.id);
  const allDrafts = hasCurrentInList ? drafts : [project, ...drafts];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-zinc-900">
              多草稿箱（IndexedDB 本地存储，无 5MB 限制）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭草稿箱"
            className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/70 px-5 py-3">
          <span className="text-xs text-zinc-500">
            共 {allDrafts.length} 篇草稿 · 切换或新建时会自动保存当前进度
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={saveCurrentToDrafts}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              <Save className="h-3.5 w-3.5 text-indigo-600" />
              保存当前稿
            </button>
            <button
              type="button"
              onClick={() => {
                createNewDraft("industry-news");
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              新建空白草稿
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {allDrafts.map((draft) => {
            const isCurrent = draft.id === project.id;
            const stats = getDraftStats(draft);
            return (
              <div
                key={draft.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                  isCurrent
                    ? "border-indigo-300 bg-indigo-50/40"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-zinc-900">
                      {draft.activeTitle.trim() ||
                        draft.topicKeyword.trim() ||
                        "未命名草稿"}
                    </span>
                    {isCurrent && (
                      <span className="shrink-0 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-medium text-white">
                        当前编辑
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span>约 {stats.chars} 字</span>
                    <span>{draft.sections.length} 段</span>
                    <span>{stats.imgCount} 张图</span>
                    {draft.updatedAt && (
                      <span>更新于 {formatTime(draft.updatedAt)}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        switchDraft(draft.id);
                        onClose();
                      }}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
                    >
                      切换编辑
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => duplicateDraft(draft.id)}
                    title="复制一份草稿"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 transition hover:bg-zinc-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    复制
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDraft(draft.id)}
                    title="删除草稿"
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
