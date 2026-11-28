import { describe, expect, it } from "vitest";
import {
  formatXArticleBodyOnly,
  formatXArticleHtml,
  formatXPostBody,
  runPublishChecks,
} from "@/lib/publishing";
import { createSampleProject } from "@/lib/templates";

describe("social_publishing pre-flight checks", () => {
  it("passes all error-level checks and formats Rich-Text H2 HTML without duplicating main title", () => {
    const project = createSampleProject();
    const report = runPublishChecks(project);
    expect(report.ready).toBe(true);
    expect(report.totalCount).toBe(6);
    expect(formatXPostBody(project)).toContain(project.activeTitle);

    const html = formatXArticleHtml(project);
    expect(html).toContain(`<h2>${project.sections[0].heading}</h2>`);
    expect(html).toContain("<p>");
    expect(html).not.toContain(project.activeTitle);
    expect(formatXArticleBodyOnly(project)).not.toContain(project.activeTitle);
  });

  it("flags middle dots, AI slop, bad endings, and inline body links", () => {
    const project = createSampleProject();
    project.activeTitle = "先说人话：OpenAI · 新模型发布";
    project.intro = "看这个链接 https://openai.com/news/";
    project.cta = "你怎么看？评论区聊聊";

    const report = runPublishChecks(project);
    expect(report.ready).toBe(false);
    expect(
      report.items.find((i) => i.id === "no-middle-dot")?.passed
    ).toBe(false);
    expect(report.items.find((i) => i.id === "no-ai-slop")?.passed).toBe(false);
    expect(
      report.items.find((i) => i.id === "conclusion-ending")?.passed
    ).toBe(false);
    expect(
      report.items.find((i) => i.id === "links-in-first-reply")?.passed
    ).toBe(false);
  });
});
