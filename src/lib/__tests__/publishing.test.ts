import { describe, expect, it } from "vitest";
import {
  formatFigureFileStem,
  formatFigureMarker,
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

  it("inserts （图一）（图二） markers right below sections that have images and matches local filenames", () => {
    const project = createSampleProject();
    const dummyPng = "data:image/png;base64,iVBORw0KGgo=";
    project.sections[0].imageDataUrl = dummyPng;
    project.sections[2].imageDataUrl = dummyPng;

    expect(formatFigureMarker(1)).toBe("（图一）");
    expect(formatFigureMarker(2)).toBe("（图二）");
    expect(formatFigureFileStem(1)).toBe("01-图一");
    expect(formatFigureFileStem(2)).toBe("02-图二");

    const plain = formatXArticleBodyOnly(project);
    const html = formatXArticleHtml(project);
    const post = formatXPostBody(project);

    expect(plain).toContain(`${project.sections[0].content.trim()}\n\n（图一）`);
    expect(plain).toContain(`${project.sections[2].content.trim()}\n\n（图二）`);
    expect(plain).not.toContain("（图三）");

    expect(html).toContain("<p>（图一）</p>");
    expect(html).toContain("<p>（图二）</p>");
    expect(post).toContain("（图一）");
    expect(post).toContain("（图二）");
  });
});
