import { describe, expect, it } from "vitest";
import {
  CURATED_SOURCES,
  getRssSources,
  getSourcesByCategory,
} from "@/lib/sources";

describe("curated news sources registry", () => {
  it("contains all 21 curated sources across 5 categories including BetterOPC", () => {
    expect(CURATED_SOURCES.length).toBe(21);
    expect(CURATED_SOURCES.some((s) => s.name === "TechCrunch AI")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "OpenAI")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "Anthropic")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "Artificial Analysis")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "LMArena")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "TLDR AI")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.url === "https://betteropc.com")).toBe(true);
  });

  it("filters sources by category and exposes RSS-enabled feeds", () => {
    expect(getSourcesByCategory("official-labs").length).toBe(6);
    expect(getSourcesByCategory("flash-media").length).toBe(7);
    expect(getSourcesByCategory("chinese").length).toBe(1);
    expect(getRssSources().length).toBeGreaterThanOrEqual(8);
  });
});
