import { describe, expect, it } from "vitest";
import {
  extractImagesFromHtml,
  matchImagesToSections,
} from "@/lib/imageExtract";

describe("original article image extractor and section matcher", () => {
  it("extracts only in-article content images and ignores og:image brand cards and logos", () => {
    const html = `
      <html>
        <head>
          <meta property="og:image" content="https://cdn.example.com/character-ai-brand-card.jpg" />
        </head>
        <body>
          <article>
            <img src="/assets/favicon.png" alt="favicon" />
            <img src="/assets/logo.svg" alt="site logo" />
            <img src="/images/company-brand.png" width="600" alt="Character.AI Logo" />
            <img src="/images/datacenter-chart.png" width="800" alt="Nvidia Southeast Asia datacenter chart" />
          </article>
        </body>
      </html>
    `;

    const list = extractImagesFromHtml(
      html,
      "https://news.example.com/nvidia-post",
      "Nvidia Report"
    );
    expect(list).toHaveLength(1);
    expect(list[0].url).toBe("https://news.example.com/images/datacenter-chart.png");
  });

  it("matches only genuinely relevant images and leaves unrelated sections empty", () => {
    const sections = [
      { id: "s1", heading: "Mass Spectra Model", content: "DeepMind spectrum chart benchmark" },
      { id: "s2", heading: "完全不相关的段落", content: "这里没有任何匹配图片" },
    ];
    const candidates = [
      {
        url: "https://example.com/character-ai.png",
        alt: "Character AI chat screenshot",
        sourceTitle: "The Verge",
        sourceUrl: "https://example.com/1",
      },
      {
        url: "https://example.com/spectrum-chart.png",
        alt: "DeepMind mass spectrum benchmark chart",
        sourceTitle: "DeepMind Blog",
        sourceUrl: "https://example.com/2",
      },
    ];

    const matched = matchImagesToSections(sections, candidates, "DeepMind mass spectra");
    expect(matched.s1?.url).toBe("https://example.com/spectrum-chart.png");
    expect(matched.s2).toBeUndefined();
  });
});
