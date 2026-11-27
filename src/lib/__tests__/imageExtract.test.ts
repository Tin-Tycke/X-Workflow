import { describe, expect, it } from "vitest";
import {
  extractImagesFromHtml,
  matchImagesToSections,
} from "@/lib/imageExtract";

describe("original article image extractor and section matcher", () => {
  it("extracts og:image and editorial img tags while filtering logos/icons", () => {
    const html = `
      <html>
        <head>
          <meta property="og:image" content="https://cdn.example.com/hero-nvidia.jpg" />
        </head>
        <body>
          <img src="/assets/favicon.png" alt="favicon" />
          <img src="/assets/logo.svg" alt="site logo" />
          <img src="/images/datacenter-chart.png" width="800" alt="Nvidia Southeast Asia datacenter chart" />
        </body>
      </html>
    `;

    const list = extractImagesFromHtml(
      html,
      "https://news.example.com/nvidia-post",
      "Nvidia Report"
    );
    expect(list).toHaveLength(2);
    expect(list[0].url).toBe("https://cdn.example.com/hero-nvidia.jpg");
    expect(list[1].url).toBe("https://news.example.com/images/datacenter-chart.png");
  });

  it("matches extracted images to the most relevant article sections", () => {
    const sections = [
      { id: "s1", heading: "东南亚数据中心", content: "Nvidia datacenter chart 算力" },
      { id: "s2", heading: "股票影响", content: "股市估值波动" },
    ];
    const candidates = [
      {
        url: "https://example.com/stock.jpg",
        alt: "股票估值图",
        sourceTitle: "财经",
        sourceUrl: "https://example.com/1",
      },
      {
        url: "https://example.com/dc.png",
        alt: "Nvidia datacenter chart",
        sourceTitle: "科技",
        sourceUrl: "https://example.com/2",
      },
    ];

    const matched = matchImagesToSections(sections, candidates);
    expect(matched.s1?.url).toBe("https://example.com/dc.png");
    expect(matched.s2?.url).toBe("https://example.com/stock.jpg");
  });
});
