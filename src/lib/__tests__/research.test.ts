import { describe, expect, it } from "vitest";
import {
  QUICK_HOTSPOT_TAGS,
  buildAngleOptions,
  buildAutoFilledDraft,
  buildDefaultFormatSuggestions,
  buildDraftPrompt,
  buildIntelPrompt,
  compileIntelToReference,
  getDefaultHotTopics,
  parseDraftFromAIResponse,
  parseRssItems,
} from "@/lib/research";
import { createSampleProject } from "@/lib/templates";
import { DEFAULT_AUTHOR } from "@/store/useSettingsStore";

describe("research, ranked Chinese summaries, and 4-type angle helpers", () => {
  it("provides broad macro topic tags and sorted hot topics with Chinese summaries", () => {
    expect(QUICK_HOTSPOT_TAGS).toContain("AI 模型");
    expect(QUICK_HOTSPOT_TAGS).toContain("时政");
    expect(QUICK_HOTSPOT_TAGS).toContain("股市财经");

    const topics = getDefaultHotTopics();
    expect(topics.length).toBeGreaterThanOrEqual(8);
    // Verify descending recommendScore
    for (let i = 1; i < topics.length; i++) {
      expect(topics[i - 1].recommendScore).toBeGreaterThanOrEqual(
        topics[i].recommendScore
      );
    }
    expect(topics.every((t) => Boolean(t.zhSummary))).toBe(true);
  });

  it("builds 4 distinct angle types (praise, oppose, review, life) and format suggestions", () => {
    const angles = buildAngleOptions("英伟达暂停东南亚芯片出货");
    expect(angles.map((a) => a.type)).toEqual([
      "praise",
      "oppose",
      "review",
      "life",
    ]);

    const formats = buildDefaultFormatSuggestions("英伟达暂停东南亚芯片出货");
    expect(formats).toHaveLength(4);
  });

  it("parses both RSS <item> and Atom <entry> feeds", () => {
    const rssXml = `
      <rss><channel>
        <item>
          <title><![CDATA[OpenAI ships desktop agent]]></title>
          <link>https://openai.com/news/1</link>
        </item>
      </channel></rss>
    `;
    expect(parseRssItems(rssXml, 5)).toHaveLength(1);

    const atomXml = `
      <feed>
        <entry>
          <title>The Verge AI exclusive</title>
          <link href="https://www.theverge.com/ai/1" />
        </entry>
      </feed>
    `;
    expect(parseRssItems(atomXml, 5)[0].link).toBe(
      "https://www.theverge.com/ai/1"
    );
  });

  it("injects long-form + voice rules into draft prompt and scrubs middle dots", () => {
    const project = createSampleProject();
    const prompt = buildDraftPrompt({ project, author: DEFAULT_AUTHOR });
    expect(prompt).toContain("大于 3000 字");
    expect(prompt).toContain("着重介绍方法与实操");
    expect(prompt).toContain("禁用间隔号");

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
  });

  it("compiles selected intel and builds 5-dimension intel prompt", () => {
    const text = compileIntelToReference([
      {
        id: "1",
        source: "X 反方",
        title: "质疑观点",
        snippet: "成本太高",
        selected: true,
      },
      {
        id: "2",
        source: "GitHub",
        title: "忽略项",
        snippet: "不选",
        selected: false,
      },
    ]);
    expect(text).toContain("质疑观点");
    expect(text).not.toContain("忽略项");

    const p = buildIntelPrompt({
      topic: "芯片管制",
      angle: "",
      mode: "industry-news",
      providerName: "Grok",
    });
    expect(p).toContain("正方支持观点");
    expect(p).toContain("反方质疑");
  });

  it("auto-fills Chinese title candidates, intro, and populated sections from English topic + intel", () => {
    const project = createSampleProject();
    project.selectedHotTopic = getDefaultHotTopics().find((t) =>
      t.title.includes("Nvidia")
    )!;
    project.intelItems = [
      {
        id: "i1",
        source: "X 反方",
        title: "东南亚云厂算力交付延迟",
        snippet: "多个数据中心项目受影响",
        url: "https://example.com/1",
        selected: true,
      },
    ];
    const draft = buildAutoFilledDraft(project);
    expect(/[\u4e00-\u9fa5]/.test(draft.activeTitle)).toBe(true);
    expect(draft.titleCandidates.length).toBe(4);
    expect(draft.intro.length).toBeGreaterThan(20);
    expect(draft.sections.every((s) => s.content.trim().length > 10)).toBe(true);
    expect(draft.firstReplyLinks).toContain("https://example.com/1");
  });
});
