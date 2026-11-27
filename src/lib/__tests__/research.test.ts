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

describe("research, RSS/Atom & voice-enforced AI draft helpers", () => {
  it("parses both RSS <item> and Atom <entry> feeds", () => {
    const rssXml = `
      <rss><channel>
        <item>
          <title><![CDATA[OpenAI ships desktop agent]]></title>
          <link>https://openai.com/news/1</link>
          <description>Official launch details</description>
        </item>
      </channel></rss>
    `;
    const rssItems = parseRssItems(rssXml, 5);
    expect(rssItems).toHaveLength(1);
    expect(rssItems[0].title).toBe("OpenAI ships desktop agent");

    const atomXml = `
      <feed>
        <entry>
          <title>The Verge AI exclusive</title>
          <link href="https://www.theverge.com/ai/1" />
          <summary>Atom summary text</summary>
        </entry>
      </feed>
    `;
    const atomItems = parseRssItems(atomXml, 5);
    expect(atomItems).toHaveLength(1);
    expect(atomItems[0].link).toBe("https://www.theverge.com/ai/1");
  });

  it("returns 10 curated topics covering official labs, media, leaderboards, and BetterOPC", () => {
    const all = getDefaultHotTopics();
    expect(all.length).toBeGreaterThanOrEqual(10);
    expect(all.some((t) => t.source === "BetterOPC")).toBe(true);
    expect(all.some((t) => t.source === "OpenAI")).toBe(true);
  });

  it("builds 4 angle options tailored to the picked topic", () => {
    const angles = buildAngleOptions("Anthropic Agent");
    expect(angles).toHaveLength(4);
    expect(angles[0].description).toContain("Anthropic Agent");
  });

  it("injects strict voice rules into draft prompt and scrubs middle dots on parse", () => {
    const project = createSampleProject();
    const prompt = buildDraftPrompt({ project, author: DEFAULT_AUTHOR });
    expect(prompt).toContain("禁用间隔号");
    expect(prompt).toContain("firstReplyLinks");

    const raw = JSON.stringify({
      titleCandidates: ["OpenAI · 新动向"],
      activeTitle: "先说人话：OpenAI · 新动向",
      intro: "不得不说 这事比想象严重",
      sections: [{ heading: "", content: "直接落到场景 · 实测结论" }],
      cta: "入口已经变了",
      firstReplyLinks: ["https://openai.com/news/"],
    });
    const parsed = parseDraftFromAIResponse(raw);
    expect(parsed?.activeTitle).toBe("OpenAI 新动向");
    expect(parsed?.intro).toBe("这事比想象严重");
    expect(parsed?.sections[0].content).toBe("直接落到场景 实测结论");
    expect(parsed?.firstReplyLinks).toEqual(["https://openai.com/news/"]);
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
    expect(text).not.toContain("Unselected Item");

    const intelPrompt = buildIntelPrompt({
      topic: "LMArena 榜单变化",
      angle: "",
      mode: "industry-news",
      providerName: "Grok (xAI)",
    });
    expect(intelPrompt).toContain("绝不编造");
  });
});
