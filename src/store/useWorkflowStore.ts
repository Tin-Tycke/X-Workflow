import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSampleProject, getContentModeMeta } from "@/lib/templates";
import type {
  ArticleProject,
  ArticleSection,
  ContentMode,
  CoverConfig,
  WorkflowStep,
} from "@/types/workflow";

export interface WorkflowState {
  currentStep: WorkflowStep;
  project: ArticleProject;
  setStep: (step: WorkflowStep) => void;
  setMode: (mode: ContentMode) => void;
  updateBrief: (
    patch: Partial<Pick<ArticleProject, "topicKeyword" | "referenceInput" | "angleInput">>
  ) => void;
  selectTopic: (topicId: string) => void;
  setActiveTitle: (title: string) => void;
  setIntro: (intro: string) => void;
  setCta: (cta: string) => void;
  addSection: () => void;
  updateSection: (id: string, patch: Partial<ArticleSection>) => void;
  removeSection: (id: string) => void;
  updateCover: (patch: Partial<CoverConfig>) => void;
  resetToSample: () => void;
  createBlankProject: (mode: ContentMode) => void;
}

function nowIso(): string {
  return new Date().toISOString();
}

export const useWorkflowStore = create<WorkflowState>()(
  persist(
    (set) => ({
      currentStep: 1,
      project: createSampleProject(),

      setStep: (currentStep) => set({ currentStep }),

      setMode: (mode) =>
        set((state) => ({
          project: {
            ...state.project,
            mode,
            updatedAt: nowIso(),
          },
        })),

      updateBrief: (patch) =>
        set((state) => ({
          project: {
            ...state.project,
            ...patch,
            updatedAt: nowIso(),
          },
        })),

      selectTopic: (topicId) =>
        set((state) => {
          const picked = state.project.topicCandidates.find(
            (item) => item.id === topicId
          );
          return {
            project: {
              ...state.project,
              selectedTopicId: topicId,
              activeTitle: picked ? picked.title : state.project.activeTitle,
              updatedAt: nowIso(),
            },
          };
        }),

      setActiveTitle: (activeTitle) =>
        set((state) => ({
          project: {
            ...state.project,
            activeTitle,
            updatedAt: nowIso(),
          },
        })),

      setIntro: (intro) =>
        set((state) => ({
          project: {
            ...state.project,
            intro,
            updatedAt: nowIso(),
          },
        })),

      setCta: (cta) =>
        set((state) => ({
          project: {
            ...state.project,
            cta,
            updatedAt: nowIso(),
          },
        })),

      addSection: () =>
        set((state) => ({
          project: {
            ...state.project,
            sections: [
              ...state.project.sections,
              {
                id: `sec-${Date.now()}`,
                heading: `章节 ${state.project.sections.length + 1}`,
                content: "",
              },
            ],
            updatedAt: nowIso(),
          },
        })),

      updateSection: (id, patch) =>
        set((state) => ({
          project: {
            ...state.project,
            sections: state.project.sections.map((section) =>
              section.id === id ? { ...section, ...patch } : section
            ),
            updatedAt: nowIso(),
          },
        })),

      removeSection: (id) =>
        set((state) => ({
          project: {
            ...state.project,
            sections: state.project.sections.filter((section) => section.id !== id),
            updatedAt: nowIso(),
          },
        })),

      updateCover: (patch) =>
        set((state) => ({
          project: {
            ...state.project,
            cover: {
              ...state.project.cover,
              ...patch,
            },
            updatedAt: nowIso(),
          },
        })),

      resetToSample: () =>
        set({
          currentStep: 1,
          project: createSampleProject(),
        }),

      createBlankProject: (mode) => {
        const meta = getContentModeMeta(mode);
        set({
          currentStep: 1,
          project: {
            id: `proj-${Date.now()}`,
            mode,
            topicKeyword: "",
            referenceInput: "",
            angleInput: "",
            topicCandidates: [],
            selectedTopicId: null,
            titleCandidates: [],
            activeTitle: "",
            intro: "",
            sections: meta.defaultSections.map((s, idx) => ({
              id: `sec-${idx + 1}`,
              heading: s.heading,
              content: "",
            })),
            cta: "",
            cover: {
              title: "",
              subtitle: "",
              badge: "X-WORKFLOW",
              theme: "obsidian",
            },
            updatedAt: nowIso(),
          },
        });
      },
    }),
    {
      name: "x-workflow-project-v1",
    }
  )
);
