"use client";

import { FileDown, FileText, Image as ImageIcon, Lightbulb } from "lucide-react";
import type { WorkflowStep } from "@/types/workflow";

interface StepIndicatorProps {
  currentStep: WorkflowStep;
  onStepChange: (step: WorkflowStep) => void;
}

const STEPS: Array<{
  step: WorkflowStep;
  title: string;
  subtitle: string;
  icon: typeof Lightbulb;
}> = [
  {
    step: 1,
    title: "选题与参考",
    subtitle: "模式模板与角度",
    icon: Lightbulb,
  },
  {
    step: 2,
    title: "结构化写稿",
    subtitle: "标题与分段正文",
    icon: FileText,
  },
  {
    step: 3,
    title: "视觉包装",
    subtitle: "5:2 封面与红框标注",
    icon: ImageIcon,
  },
  {
    step: 4,
    title: "导出交付",
    subtitle: ".docx 与 X 纯文本",
    icon: FileDown,
  },
];

export function StepIndicator({
  currentStep,
  onStepChange,
}: StepIndicatorProps) {
  return (
    <nav aria-label="工作流步骤" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {STEPS.map(({ step, title, subtitle, icon: Icon }) => {
        const active = currentStep === step;
        const completed = currentStep > step;
        return (
          <button
            key={step}
            type="button"
            onClick={() => onStepChange(step)}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
              active
                ? "border-indigo-500 bg-indigo-500/10 text-zinc-100 shadow-sm"
                : completed
                ? "border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700"
                : "border-zinc-800/70 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                active
                  ? "bg-indigo-500 text-white"
                  : completed
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">
                {step}. {title}
              </div>
              <div className="truncate text-[11px] text-zinc-400">{subtitle}</div>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
