import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { idbStorage } from "@/lib/idbStorage";
import {
  buildAngleOptions,
  buildAutoFilledDraft,
  buildDefaultFormatSuggestions,
  compileIntelToReference,
  getDefaultHotTopics,
  type GeneratedDraftPayload,
} from "@/lib/research";
import {
  convertToSimplified,
  convertToTraditional,
  type TargetAudience,
} from "@/lib/scriptConvert";
import { createSampleProject, getContentModeMeta } from "@/lib/templates";
import type {
  AngleOption,
  ArticleProject,
  ArticleSection,
  ContentMode,
  CoverConfig,
  FormatSuggestion,
  HotTopic,
  IntelItem,
  TopicStage,
  WorkflowStep,
} from "@/types/workflow";

export interface WorkflowState {
  currentStep: WorkflowStep;
  project: ArticleProject;
  setStep: (step: WorkflowStep) => void;
  setTargetAudience: (audience: TargetAudience) => void;
  convertProjectScript: (target: "zh-CN" | "zh-TW") => void;
  setTopicStage: (stage: TopicStage) => void;
  setSearchQuery: (query: string) => void;
  setHotTopics: (topics: HotTopic[]) => void;
  updateHotTopicSummaries: (
    summaries: Array<{ id: string; zhSummary: string; recommendScore: number }>
  ) => void;
  setAngleAndFormatSuggestions: (
    angles: AngleOption[],
    formats?: FormatSuggestion[]
  ) => void;
  pickHotTopic: (topic: HotTopic) => void;
  pickAngle: (angle: string) => void;
  pickFormat: (mode: ContentMode) => void;
  setIntelItems: (items: IntelItem[]) => void;
  toggleIntelItem: (id: string) => void;
  addManualIntel: (title: string, snippet: string, url?: string) => void;
  commitIntelAndStartDraft: () => void;
  autoFillDraftFromIntel: () => void;
  applyGeneratedDraft: (payload: GeneratedDraftPayload) => void;
  setMode: (mode: ContentMode) => void;
  updateBrief: (
    patch: Partial<
      Pick<ArticleProject, "topicKeyword" | "referenceInput" | "angleInput">
    >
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

      setTargetAudience: (targetAudience) =>
        set((state) => ({
          project: {
            ...state.project,
            targetAudience,
            updatedAt: nowIso(),
          },
        })),

      convertProjectScript: (target) =>
        set((state) => {
          const fn =
            target === "zh-TW" ? convertToTraditional : convertToSimplified;
          return {
            project: {
              ...state.project,
              targetAudience: target,
              activeTitle: fn(state.project.activeTitle),
              titleCandidates: state.project.titleCandidates.map(fn),
              intro: fn(state.project.intro),
              sections: state.project.sections.map((s) => ({
                ...s,
                heading: fn(s.heading),
                content: fn(s.content),
                imageCaption: s.imageCaption ? fn(s.imageCaption) : undefined,
              })),
              cta: fn(state.project.cta),
              cover: {
                ...state.project.cover,
                title: fn(state.project.cover.title),
                subtitle: fn(state.project.cover.subtitle),
                badge: fn(state.project.cover.badge),
              },
              updatedAt: nowIso(),
            },
          };
        }),

      setTopicStage: (topicStage) =>
        set((state) => ({
          project: {
            ...state.project,
            topicStage,
            updatedAt: nowIso(),
          },
        })),

      setSearchQuery: (searchQuery) =>
        set((state) => ({
          project: {
            ...state.project,
            searchQuery,
            updatedAt: nowIso(),
          },
        })),

      setHotTopics: (hotTopics) =>
        set((state) => ({
          project: {
            ...state.project,
            hotTopics,
            updatedAt: nowIso(),
          },
        })),

      updateHotTopicSummaries: (summaries) =>
        set((state) => {
          const map = new Map(summaries.map((s) => [s.id, s]));
          const updated = (state.project.hotTopics ?? [])
            .map((t) => {
              const hit = map.get(t.id);
              if (!hit) return t;
              return {
                ...t,
                zhSummary: hit.zhSummary || t.zhSummary,
                recommendScore: hit.recommendScore || t.recommendScore,
                heat: `推荐 ${hit.recommendScore || t.recommendScore}`,
              };
            })
            .sort((a, b) => b.recommendScore - a.recommendScore);
          return {
            project: {
              ...state.project,
              hotTopics: updated,
              updatedAt: nowIso(),
            },
          };
        }),

      setAngleAndFormatSuggestions: (angles, formats) =>
        set((state) => ({
          project: {
            ...state.project,
            angleOptions: angles.length > 0 ? angles : state.project.angleOptions,
            formatSuggestions:
              formats && formats.length > 0
                ? formats
                : state.project.formatSuggestions,
            updatedAt: nowIso(),
          },
        })),

      pickHotTopic: (topic) =>
        set((state) => ({
          project: {
            ...state.project,
            selectedHotTopic: topic,
            topicKeyword: topic.title,
            angleOptions: buildAngleOptions(topic.title),
            formatSuggestions: buildDefaultFormatSuggestions(topic.title),
            topicStage: "angle",
            updatedAt: nowIso(),
          },
        })),

      pickAngle: (angle) =>
        set((state) => ({
          project: {
            ...state.project,
            selectedAngle: angle,
            angleInput: angle,
            topicStage: "format",
            updatedAt: nowIso(),
          },
        })),

      pickFormat: (mode) =>
        set((state) => {
          const nextProj: ArticleProject = {
            ...state.project,
            mode,
            topicStage: "research",
          };
          const autoFilled = buildAutoFilledDraft(nextProj);
          return {
            project: {
              ...nextProj,
              titleCandidates: autoFilled.titleCandidates,
              activeTitle: autoFilled.activeTitle,
              intro: autoFilled.intro,
              sections: autoFilled.sections.map((s, idx) => ({
                id: `sec-auto-${idx + 1}`,
                heading: s.heading,
                content: s.content,
                imageCaption: s.imageCaption,
              })),
              cta: autoFilled.cta,
              firstReplyLinks: autoFilled.firstReplyLinks ?? [],
              cover: {
                ...state.project.cover,
                title: autoFilled.coverTitle || autoFilled.activeTitle,
                subtitle:
                  autoFilled.coverSubtitle || state.project.cover.subtitle,
              },
              updatedAt: nowIso(),
            },
          };
        }),

      setIntelItems: (intelItems) =>
        set((state) => ({
          project: {
            ...state.project,
            intelItems,
            updatedAt: nowIso(),
          },
        })),

      toggleIntelItem: (id) =>
        set((state) => ({
          project: {
            ...state.project,
            intelItems: state.project.intelItems.map((item) =>
              item.id === id ? { ...item, selected: !item.selected } : item
            ),
            updatedAt: nowIso(),
          },
        })),

      addManualIntel: (title, snippet, url) =>
        set((state) => ({
          project: {
            ...state.project,
            intelItems: [
              {
                id: `intel-manual-${Date.now()}`,
                source: "网页剪藏",
                title: title.trim() || "手动补充情报",
                snippet: snippet.trim(),
                url: url?.trim() || undefined,
                selected: true,
              },
              ...state.project.intelItems,
            ],
            updatedAt: nowIso(),
          },
        })),

      commitIntelAndStartDraft: () =>
        set((state) => {
          const compiled = compileIntelToReference(state.project.intelItems);
          const autoFilled = buildAutoFilledDraft(state.project);
          return {
            currentStep: 2,
            project: {
              ...state.project,
              referenceInput: compiled || state.project.referenceInput,
              titleCandidates: autoFilled.titleCandidates,
              activeTitle: autoFilled.activeTitle,
              intro: autoFilled.intro,
              sections: autoFilled.sections.map((s, idx) => ({
                id: `sec-auto-${idx + 1}-${Date.now()}`,
                heading: s.heading,
                content: s.content,
                imageCaption: s.imageCaption,
              })),
              cta: autoFilled.cta,
              firstReplyLinks: autoFilled.firstReplyLinks ?? [],
              cover: {
                ...state.project.cover,
                title: autoFilled.coverTitle || autoFilled.activeTitle,
                subtitle:
                  autoFilled.coverSubtitle || state.project.cover.subtitle,
              },
              updatedAt: nowIso(),
            },
          };
        }),

      autoFillDraftFromIntel: () =>
        set((state) => {
          const compiled = compileIntelToReference(state.project.intelItems);
          const autoFilled = buildAutoFilledDraft(state.project);
          return {
            project: {
              ...state.project,
              referenceInput: compiled || state.project.referenceInput,
              titleCandidates: autoFilled.titleCandidates,
              activeTitle: autoFilled.activeTitle,
              intro: autoFilled.intro,
              sections: autoFilled.sections.map((s, idx) => ({
                id: `sec-auto-${idx + 1}-${Date.now()}`,
                heading: s.heading,
                content: s.content,
                imageCaption: s.imageCaption,
              })),
              cta: autoFilled.cta,
              firstReplyLinks: autoFilled.firstReplyLinks ?? [],
              cover: {
                ...state.project.cover,
                title: autoFilled.coverTitle || autoFilled.activeTitle,
                subtitle:
                  autoFilled.coverSubtitle || state.project.cover.subtitle,
              },
              updatedAt: nowIso(),
            },
          };
        }),

      applyGeneratedDraft: (payload) =>
        set((state) => {
          const compiled = compileIntelToReference(state.project.intelItems);
          const intelLinks = (state.project.intelItems ?? [])
            .filter((i) => i.selected && i.url)
            .map((i) => i.url as string);
          const mergedLinks = Array.from(
            new Set([...(payload.firstReplyLinks ?? []), ...intelLinks])
          );
          return {
            currentStep: 2,
            project: {
              ...state.project,
              referenceInput: compiled || state.project.referenceInput,
              titleCandidates: payload.titleCandidates,
              activeTitle: payload.activeTitle,
              intro: payload.intro,
              sections: payload.sections.map((s, idx) => ({
                id: `sec-ai-${idx + 1}-${Date.now()}`,
                heading: s.heading,
                content: s.content,
                imageCaption: s.imageCaption,
              })),
              cta: payload.cta,
              firstReplyLinks: mergedLinks,
              cover: {
                ...state.project.cover,
                title: payload.coverTitle || payload.activeTitle,
                subtitle:
                  payload.coverSubtitle || state.project.cover.subtitle,
              },
              updatedAt: nowIso(),
            },
          };
        }),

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
            sections: state.project.sections.filter(
              (section) => section.id !== id
            ),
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
            targetAudience: "zh-CN",
            topicStage: "search",
            searchQuery: "",
            hotTopics: getDefaultHotTopics(),
            selectedHotTopic: null,
            angleOptions: [],
            formatSuggestions: buildDefaultFormatSuggestions(""),
            selectedAngle: "",
            intelItems: [],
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
            firstReplyLinks: [],
            cover: {
              title: "",
              subtitle: "",
              badge: "X-WORKFLOW",
              theme: "minimal-light",
              layout: "left-editorial",
              font: "sans",
            },
            updatedAt: nowIso(),
          },
        });
      },
    }),
    {
      name: "x-workflow-project-v2",
      storage: createJSONStorage(() => idbStorage),
    }
  )
);
