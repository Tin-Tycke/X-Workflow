import { describe, expect, it } from "vitest";
import {
  buildChineseExportDirName,
  formatFigureFileStem,
  formatFigureMarker,
  formatXArticleBodyOnly,
  formatXArticleHtml,
  formatXPostBody,
  runPublishChecks,
  selectKeySourceLinks,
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

  it("flags middle dots, AI slop, bad endings, and more than 3 reference links", () => {
    const project = createSampleProject();
    project.activeTitle = "先说人话：OpenAI · 新模型发布";
    project.cta = "你怎么看？评论区聊聊";
    project.firstReplyLinks = [
      "https://openai.com/1",
      "https://openai.com/2",
      "https://openai.com/3",
      "https://openai.com/4",
    ];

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

  it("selects at most 3 relevant source links, filters Google News redirects, and appends them to body", () => {
    const picked = selectKeySourceLinks(
      [
        "https://news.google.com/rss/articles/CBMi_noisy_redirect",
        "https://www.theverge.com/character-ai-unrelated",
        "https://deepmind.google/blog/interpreting-mass-spectra/",
        "https://arxiv.org/abs/2611.33161",
        "https://github.com/google-deepmind/mass-spectra",
      ],
      "interpreting mass spectra deepmind",
      "https://deepmind.google/blog/interpreting-mass-spectra/",
      3
    );
    expect(picked.length).toBeLessThanOrEqual(3);
    expect(picked[0]).toBe("https://deepmind.google/blog/interpreting-mass-spectra/");
    expect(picked.some((u) => u.includes("news.google.com"))).toBe(false);

    const project = createSampleProject();
    project.firstReplyLinks = picked;
    expect(formatXArticleBodyOnly(project)).toContain("参考出处");
    expect(formatXArticleHtml(project)).toContain("<h2>参考出处</h2>");

    const dirName = buildChineseExportDirName(
      "谷歌质谱AI：如何改写药物研发？",
      new Date(2026, 10, 28, 12, 45)
    );
    expect(dirName).toBe("2026-11-28_1245_谷歌质谱AI：如何改写药物研发？");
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
