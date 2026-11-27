import { describe, expect, it } from "vitest";
import {
  buildAngleOptions,
  buildDraftPrompt,
  buildIntelPrompt,
  compileIntelToReference,
  getDefaultHotTopics,
  parseDraftFromAIResponse,
  parseRssItems,
} from "@/lib/research";
import { createSampleProject } from "@/lib/templates";
import { DEFAULT_AUTHOR } from "@/store/useSettingsStore";

describe("research, RSS & AI draft helpers", () => {
  it("parses Google News RSS XML items safely", () => {
    const xml = `
      <rss><channel>
        <item>
          <title><![CDATA[全球 AI 硬件竞赛提速 - 科技日报]]></title>
          <link>https://example.com/news/1</link>
          <pubDate>Fri, 27 Nov 2026 10:00:00 GMT</pubDate>
          <source url="https://example.com">科技日报</source>
        </item>
      </channel></rss>
    `;
    const items = parseRssItems(xml, 5);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("全球 AI 硬件竞赛提速 - 科技日报");
    expect(items[0].source).toBe("科技日报");
  });

  it("returns broad curated hot topics and generates custom topic for unmatched queries", () => {
    const all = getDefaultHotTopics();
    expect(all.length).toBeGreaterThanOrEqual(5);
    expect(all.some((t) => t.tag === "商业财经")).toBe(true);
    expect(all.some((t) => t.tag === "消费趋势")).toBe(true);

    const custom = getDefaultHotTopics("低空经济");
    expect(custom[0].title).toContain("低空经济");
  });

  it("builds 4 angle options tailored to the picked topic", () => {
    const angles = buildAngleOptions("一人公司");
    expect(angles).toHaveLength(4);
    expect(angles[0].description).toContain("一人公司");
  });

  it("compiles only selected intel items into reference text", () => {
    const text = compileIntelToReference([
      {
        id: "1",
        source: "新闻资讯",
        title: "Selected Item",
        snippet: "Key fact A",
        url: "https://example.com/a",
        selected: true,
      },
      {
        id: "2",
        source: "GitHub",
        title: "Unselected Item",
        snippet: "Key fact B",
        selected: false,
      },
    ]);
    expect(text).toContain("Selected Item");
    expect(text).toContain("https://example.com/a");
    expect(text).not.toContain("Unselected Item");
  });

  it("builds intel & draft prompts even when angle is omitted", () => {
    const intelPrompt = buildIntelPrompt({
      topic: "理性消费趋势",
      angle: "",
      mode: "industry-news",
      providerName: "Grok (xAI)",
    });
    expect(intelPrompt).toContain("由你自动选择");

    const project = createSampleProject();
    project.selectedAngle = "";
    const draftPrompt = buildDraftPrompt({ project, author: DEFAULT_AUTHOR });
    expect(draftPrompt).toContain("JSON");
    expect(draftPrompt).toContain(DEFAULT_AUTHOR.handle);
  });

  it("parses both JSON and Markdown AI draft responses", () => {
    const jsonRaw = `\`\`\`json
    {
      "titleCandidates": ["标题A", "标题B"],
      "activeTitle": "标题A",
      "intro": "这是引言",
      "sections": [{ "heading": "一、背景", "content": "正文内容" }],
      "cta": "欢迎讨论"
    }
    \`\`\``;
    const fromJson = parseDraftFromAIResponse(jsonRaw);
    expect(fromJson?.activeTitle).toBe("标题A");
    expect(fromJson?.sections).toHaveLength(1);

    const mdRaw = `# Markdown 标题\n\n开头一段话。\n\n## 一、核心观点\n\n这里是详细拆解。`;
    const fromMd = parseDraftFromAIResponse(mdRaw);
    expect(fromMd?.activeTitle).toBe("Markdown 标题");
    expect(fromMd?.sections[0].heading).toBe("一、核心观点");
  });
});
