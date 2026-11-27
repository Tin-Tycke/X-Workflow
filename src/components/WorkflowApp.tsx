"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SettingsModal } from "@/components/SettingsModal";
import { StepIndicator } from "@/components/StepIndicator";
import { TopBar } from "@/components/TopBar";
import { StepDraft } from "@/components/steps/StepDraft";
import { StepExport } from "@/components/steps/StepExport";
import { StepTopic } from "@/components/steps/StepTopic";
import { StepVisual } from "@/components/steps/StepVisual";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { WorkflowStep } from "@/types/workflow";

export function WorkflowApp() {
  const { currentStep, setStep } = useWorkflowStore();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const goPrev = () => {
    if (currentStep > 1) setStep((currentStep - 1) as WorkflowStep);
  };

  const goNext = () => {
    if (currentStep < 4) setStep((currentStep + 1) as WorkflowStep);
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <TopBar onOpenSettings={() => setSettingsOpen(true)} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <StepIndicator currentStep={currentStep} onStepChange={setStep} />

        <div className="flex-1">
          {currentStep === 1 && (
            <StepTopic onOpenSettings={() => setSettingsOpen(true)} />
          )}
          {currentStep === 2 && <StepDraft />}
          {currentStep === 3 && <StepVisual />}
          {currentStep === 4 && <StepExport />}
        </div>

        {/* Step Navigation Footer */}
        <footer className="flex items-center justify-between border-t border-zinc-800/80 pt-4">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentStep === 1}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            上一步
          </button>

          <span className="text-xs text-zinc-500">
            当前进度：Step {currentStep} / 4
          </span>

          <button
            type="button"
            onClick={goNext}
            disabled={currentStep === 4}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            下一步
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </footer>
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
