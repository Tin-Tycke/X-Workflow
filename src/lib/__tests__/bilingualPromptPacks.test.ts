import { beforeEach, describe, expect, it } from "vitest";
import { exportToMarkdown } from "@/lib/exporter";
import { countEnglishWords, runPublishChecks } from "@/lib/publishing";
import { buildDraftPrompt, parseDraftFromAIResponse } from "@/lib/research";
import { createSampleProject } from "@/lib/templates";
import { DEFAULT_AUTHOR } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("Bilingual prompt packs, private zhGloss, and bug fixes", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkflowStore.getState().resetToSample();
  });

  it("switches between approved English and Chinese draft prompt packs by targetAudience", () => {
    const enProj = createSampleProject();
    enProj.targetAudience = "en";
    const enPrompt = buildDraftPrompt({ project: enProj, author: DEFAULT_AUTHOR });
    expect(enPrompt).toContain("zhGloss");
    expect(enPrompt).toContain("900 到 1600 个英文单词");

    const zhProj = createSampleProject();
    zhProj.targetAudience = "zh-CN";
    const zhPrompt = buildDraftPrompt({ project: zhProj, author: DEFAULT_AUTHOR });
    expect(zhPrompt).toContain("1500 到 2500 字");
    expect(zhPrompt).toContain("简体中文");
  });

  it("parses structured paragraph-array JSON with private zhGloss fields", () => {
    const raw = JSON.stringify({
      titleCandidates: ["Gemini Changed My Toolchain"],
      activeTitle: "Gemini Changed My Toolchain",
      titleZhGloss: "主张：Gemini 正在重写开发者的默认工具链",
      intro: {
        paragraphs: [
          {
            id: "p-intro-1",
            en: "Most developers still treat model upgrades like faster autocomplete.",
            zhGloss: "开头直指多数开发者还停留在旧心智",
          },
        ],
      },
      sections: [
        {
          id: "sec-1",
          heading: "The bottleneck moved from typing to review",
          headingZhGloss: "瓶颈已经从写代码转移到代码审查",
          paragraphs: [
            {
              id: "p-s1-1",
              en: "In my own repos, generation takes seconds while verification takes twenty minutes.",
              zhGloss: "用自己仓库的耗时对比说明瓶颈转移",
            },
          ],
        },
      ],
      cta: {
        paragraphs: [
          {
            id: "p-cta-1",
            en: "Time your next PR review before buying another seat.",
            zhGloss: "给出今天就能做的一步实操建议",
          },
        ],
      },
      sources: [{ url: "https://deepmind.google/blog/gemini/", title: "DeepMind", supports: "claim" }],
      firstReplyLinks: ["https://deepmind.google/blog/gemini/"],
    });

    const parsed = parseDraftFromAIResponse(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.titleZhGloss).toContain("默认工具链");
    expect(parsed?.introZhGloss).toContain("旧心智");
    expect(parsed?.sections[0].headingZhGloss).toContain("代码审查");
    expect(parsed?.sections[0].contentZhGloss).toContain("瓶颈转移");
    expect(parsed?.ctaZhGloss).toContain("实操建议");
  });

  it("clears stale zhGloss when picking a new topic so old drafts never bleed over", () => {
    const store = useWorkflowStore.getState();
    useWorkflowStore.setState((s) => ({
      project: {
        ...s.project,
        titleZhGloss: "旧稿 DeepSeek 概要",
        introZhGloss: "旧稿开头概要",
        ctaZhGloss: "旧稿结尾概要",
      },
    }));

    store.pickHotTopic({
      id: "new-1",
      title: "New Gemini Topic",
      zhSummary: "新话题",
      summary: "New",
      recommendScore: 95,
      tag: "AI",
      source: "Google",
      channel: "english",
      heat: "推荐 95",
    });

    const next = useWorkflowStore.getState().project;
    expect(next.titleZhGloss).toBeUndefined();
    expect(next.introZhGloss).toBeUndefined();
    expect(next.ctaZhGloss).toBeUndefined();
  });

  it("uses English word count for en drafts, rejects empty sections, and outputs English Author line in Markdown", () => {
    const project = createSampleProject();
    project.targetAudience = "en";
    project.activeTitle = "Why Agent Toolchains Break In Production";
    project.intro = "Every team demo looks clean until real data arrives.";
    project.sections = [
      { id: "s1", heading: "Empty Section", content: "" },
    ];
    project.cta = "Measure your verification latency today.";

    const emptyReport = runPublishChecks(project);
    expect(
      emptyReport.items.find((i) => i.id === "body-completeness")?.passed
    ).toBe(false);

    project.sections[0].content =
      "When you wire three autonomous agents into a single repository without strict test gates, silent regressions compound within hours and destroy review velocity across the entire engineering team.";
    expect(countEnglishWords(project)).toBeGreaterThanOrEqual(30);

    const okReport = runPublishChecks(project);
    const bodyItem = okReport.items.find((i) => i.id === "body-completeness");
    expect(bodyItem?.passed).toBe(true);
    expect(bodyItem?.detail).toContain("英文正文约");

    const md = exportToMarkdown(project, "@Tynric_carter");
    expect(md).toContain("> Author: @Tynric_carter");
    expect(md).not.toContain("> 作者：");
  });
});
