import { describe, expect, it } from "vitest";
import {
  buildCleanFallbackSummary,
  needsChineseTranslation,
  stripHtmlAndNoise,
} from "@/lib/topicSummary";

describe("topicSummary clean gist helpers", () => {
  it("strips HTML tags, entities, and middle dots", () => {
    expect(
      stripHtmlAndNoise("<p>OpenAI &amp; Anthropic · new release</p>")
    ).toBe("OpenAI & Anthropic new release");
  });

  it("never injects boilerplate UI instructions into fallback summaries", () => {
    const out = buildCleanFallbackSummary(
      "GPT-6 models demonstrate intrinsic protein-design capabilities",
      ""
    );
    expect(out).toBe(
      "GPT-6 models demonstrate intrinsic protein-design capabilities"
    );
    expect(out).not.toContain("可点");
    expect(out).not.toContain("自动生成");
    expect(out).not.toContain("英文一手热点");
  });

  it("uses concise non-duplicate summary when provided", () => {
    const out = buildCleanFallbackSummary(
      "OpenAI releases new model",
      "The model improves reasoning benchmarks by 30% across coding and biology tasks."
    );
    expect(out).toContain("improves reasoning benchmarks");
  });

  it("detects when English text needs Chinese translation", () => {
    expect(
      needsChineseTranslation(
        "GPT-6 models demonstrate intrinsic protein-design capabilities"
      )
    ).toBe(true);
    expect(needsChineseTranslation("GPT-6 模型展现出原生蛋白质设计能力")).toBe(
      false
    );
  });
});
