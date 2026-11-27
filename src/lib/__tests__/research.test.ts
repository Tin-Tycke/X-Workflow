import { describe, expect, it } from "vitest";
import {
  buildAngleOptions,
  buildIntelPrompt,
  compileIntelToReference,
  getDefaultHotTopics,
} from "@/lib/research";

describe("research & progressive funnel helpers", () => {
  it("returns curated hot topics and generates custom topic for unmatched queries", () => {
    const all = getDefaultHotTopics();
    expect(all.length).toBeGreaterThanOrEqual(4);

    const matched = getDefaultHotTopics("Agent");
    expect(matched.some((t) => t.title.includes("Agent"))).toBe(true);

    const custom = getDefaultHotTopics("Quantum Banana 9000");
    expect(custom[0].title).toContain("Quantum Banana 9000");
  });

  it("builds 4 angle options tailored to the picked topic", () => {
    const angles = buildAngleOptions("Cursor Agent");
    expect(angles).toHaveLength(4);
    expect(angles[0].description).toContain("Cursor Agent");
  });

  it("compiles only selected intel items into reference text", () => {
    const text = compileIntelToReference([
      {
        id: "1",
        source: "Hacker News",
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

  it("builds structured intel prompt for external AI", () => {
    const prompt = buildIntelPrompt({
      topic: "AI Agent 自动化",
      angle: "实操提效",
      mode: "tool-review",
      providerName: "Grok (xAI)",
    });
    expect(prompt).toContain("Grok (xAI)");
    expect(prompt).toContain("AI Agent 自动化");
    expect(prompt).toContain("实操提效");
  });
});
