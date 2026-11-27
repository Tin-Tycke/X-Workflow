import { describe, expect, it } from "vitest";
import {
  CURATED_SOURCES,
  getRssSources,
  getSourcesByCategory,
} from "@/lib/sources";

describe("curated news sources registry", () => {
  it("contains all 27 curated sources including smol.ai, The Batch, HF Papers, alphaXiv, arXiv, Horizon, and BetterOPC", () => {
    expect(CURATED_SOURCES.length).toBe(27);
    expect(
      CURATED_SOURCES.some((s) => s.url === "https://github.com/Thysrael/Horizon")
    ).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.url === "https://news.smol.ai/")).toBe(true);
    expect(
      CURATED_SOURCES.some((s) => s.url === "https://www.deeplearning.ai/the-batch/")
    ).toBe(true);
    expect(
      CURATED_SOURCES.some((s) => s.url === "https://huggingface.co/papers")
    ).toBe(true);
    expect(
      CURATED_SOURCES.some((s) => s.url === "https://www.alphaxiv.org/")
    ).toBe(true);
    expect(
      CURATED_SOURCES.some((s) => s.url === "https://arxiv.org/list/cs.AI/recent")
    ).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "Artificial Analysis")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.name === "LMArena")).toBe(true);
    expect(CURATED_SOURCES.some((s) => s.url === "https://betteropc.com")).toBe(true);
  });

  it("filters sources by category and exposes RSS-enabled feeds", () => {
    expect(getSourcesByCategory("official-labs").length).toBe(6);
    expect(getSourcesByCategory("flash-media").length).toBe(7);
    expect(getSourcesByCategory("leaderboards").length).toBe(7);
    expect(getSourcesByCategory("chinese").length).toBe(1);
    expect(getRssSources().length).toBeGreaterThanOrEqual(10);
  });
});
