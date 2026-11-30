"use client";

import { useState } from "react";
import { ImageIcon, Loader2 } from "lucide-react";
import { attachSourceImages, writeCoverDataUrl } from "@/lib/articleHandoff";
import { StepVisual } from "@/components/steps/StepVisual";
import { useWorkflowStore } from "@/store/useWorkflowStore";

interface StepImagesProps {
  onOpenSettings: () => void;
}

export function StepImages({ onOpenSettings }: StepImagesProps) {
  const { project, updateSection, setHandoffNotice, setStep } = useWorkflowStore();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    const imageNotice = await attachSourceImages(
      useWorkflowStore.getState().project,
      updateSection
    );
    const coverNotice = writeCoverDataUrl(useWorkflowStore.getState().project);
    const text = `${imageNotice} ${coverNotice}`;
    setNotice(text);
    setHandoffNotice(text);
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-zinc-900">生成配图</h2>
        <p className="text-xs text-zinc-500">
          只挂和正文对得上、图注完整的图。对不上就留空，并说明原因。
        </p>
      </div>
      <button
        type="button"
        onClick={() => void generate()}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
        生成配图
      </button>
      {notice && (
        <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700">
          {notice}
        </p>
      )}
      <ul className="space-y-2 text-xs text-zinc-600">
        {project.sections.map((section, index) => (
          <li key={section.id} className="rounded-lg border border-zinc-200 px-3 py-2">
            <span className="font-medium text-zinc-800">
              {section.heading || `第 ${index + 1} 节`}
            </span>
            {section.imageDataUrl ? (
              <span> · 已配图：{section.imageCaption || "图注待补"}</span>
            ) : (
              <span> · 已留空。没有对题且图注完整的图，不会拿别的图凑。</span>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setStep(4)}
        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
      >
        去发布
      </button>
      <details className="rounded-xl border border-zinc-200 px-4 py-3 text-xs">
        <summary className="cursor-pointer font-medium text-zinc-800">微调封面</summary>
        <div className="pt-4">
          <StepVisual onOpenSettings={onOpenSettings} />
        </div>
      </details>
    </div>
  );
}
