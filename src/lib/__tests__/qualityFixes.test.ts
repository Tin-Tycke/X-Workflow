import { beforeEach, describe, expect, it } from "vitest";
import {
  countArticleChars,
  runPublishChecks,
  selectKeySourceLinks,
} from "@/lib/publishing";
import { parseRssItems } from "@/lib/research";
import { createSampleProject } from "@/lib/templates";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("Quality fixes #2, #3, #5, #6", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkflowStore.getState().resetToSample();
  });

  it("#2: parseRssItems stores full summaries without mid-word truncation", () => {
    const longDesc =
      "Google DeepMind introduces a new mass spectrometry model that predicts molecular structures directly from experimental spectra with significantly higher accuracy across benchmark chemical datasets without cutting off mid-word.";
    const xml = `<rss><channel><item><title>Mass Spectra AI</title><link>https://deepmind.google/blog/mass-spectra/</link><description>${longDesc}</description></item></channel></rss>`;
    const parsed = parseRssItems(xml, 5);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].summary).toBe(longDesc);
  });

  it("#3: uses one unified character count across Step 2 and Step 4 pre-flight checks", () => {
    const project = createSampleProject();
    project.firstReplyLinks = [
      "https://deepmind.google/blog/interpreting-mass-spectra/",
    ];
    const unified = countArticleChars(project);
    const report = runPublishChecks(project);
    const bodyItem = report.items.find((i) => i.id === "body-completeness");
    expect(bodyItem?.detail).toContain(`当前正文约 ${unified} 字`);
  });

  it("#5: selectKeySourceLinks drops unrelated URLs (e.g. OpenAI planets) even when stop words overlap", () => {
    const links = selectKeySourceLinks(
      [
        "https://openai.com/index/searching-for-distant-planets-with-astra",
        "https://www.theverge.com/policy/character-ai-sale",
        "https://deepmind.google/blog/interpreting-mass-spectra-with-ai/",
      ],
      "Interpreting mass spectra with AI",
      "https://deepmind.google/blog/interpreting-mass-spectra-with-ai/",
      3
    );
    expect(links).toEqual([
      "https://deepmind.google/blog/interpreting-mass-spectra-with-ai/",
    ]);
  });

  it("#6: section IDs remain strictly unique and ordering never mutates spontaneously", () => {
    const store = useWorkflowStore.getState();
    store.addSection();
    store.addSection();
    const sections = useWorkflowStore.getState().project.sections;
    const ids = sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);

    // Updating a section content preserves exact section ordering
    store.updateSection(ids[1], { content: "更新第二段正文" });
    expect(
      useWorkflowStore.getState().project.sections.map((s) => s.id)
    ).toEqual(ids);
  });
});
