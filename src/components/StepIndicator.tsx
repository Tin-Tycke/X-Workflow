"use client";

import type { WorkflowStep } from "@/types/workflow";

interface StepIndicatorProps {
  currentStep: WorkflowStep;
  onStepChange: (step: WorkflowStep) => void;
}

const STEPS: Array<{ step: WorkflowStep; label: string }> = [
  { step: 1, label: "选题" },
  { step: 2, label: "写稿" },
  { step: 3, label: "视觉" },
  { step: 4, label: "导出" },
];

export function StepIndicator({
  currentStep,
  onStepChange,
}: StepIndicatorProps) {
  return (
    <nav
      aria-label="工作流步骤"
      className="flex items-center justify-center"
    >
      <div className="inline-flex items-center gap-1 rounded-full border border-zinc-800/80 bg-zinc-900/50 p-1">
        {STEPS.map(({ step, label }) => {
          const active = currentStep === step;
          return (
            <button
              key={step}
              type="button"
              onClick={() => onStepChange(step)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-zinc-100 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <span
                className={`text-[11px] ${
                  active ? "text-zinc-600" : "text-zinc-500"
                }`}
              >
                0{step}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
