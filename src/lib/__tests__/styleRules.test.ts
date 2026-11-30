import { describe, expect, it } from "vitest";
import {
  DEFAULT_VOICE_RULES,
  checkVoiceViolations,
  sanitizeVoiceText,
} from "@/lib/styleRules";

describe("voice rules & anti-AI-slop linter", () => {
  it("includes key user voice rules", () => {
    expect(DEFAULT_VOICE_RULES).toContain("禁用间隔号「·」");
    expect(DEFAULT_VOICE_RULES).toContain("禁止铺垫表态");
    expect(DEFAULT_VOICE_RULES).toContain("链接放首评");
  });

  it("strips middle dots and forbidden AI-slop openers", () => {
    const dirty = "先说人话：OpenAI · Anthropic 都在抢桌面入口";
    const clean = sanitizeVoiceText(dirty);
    expect(clean).not.toContain("·");
    expect(clean).not.toContain("先说人话");
    expect(clean).toBe("OpenAI Anthropic 都在抢桌面入口");
  });

  it("detects voice violations accurately", () => {
    const warnings = checkVoiceViolations(
      "不得不说 OpenAI · 新模型很强，你怎么看？评论区聊聊"
    );
    expect(warnings.length).toBe(3);
    expect(warnings.map((w) => w.rule)).toEqual([
      "禁用间隔号",
      "禁止铺垫表态",
      "结尾收束规范",
    ]);

    expect(
      checkVoiceViolations("这件事严重在入口被操作系统直接接管 第三方工具活不下去")
    ).toEqual([]);
  });

  it("detects English clichés and strips them without touching the claim", () => {
    const dirty =
      "Let's dive in. It's worth noting that Gemini's toolchain change is the story, not a game-changer slogan.";
    const warnings = checkVoiceViolations(dirty);
    expect(warnings.map((warning) => warning.rule)).toContain("英文套话");
    const clean = sanitizeVoiceText(dirty);
    expect(clean.toLowerCase()).not.toContain("dive in");
    expect(clean.toLowerCase()).not.toContain("game-changer");
    expect(clean).toContain("Gemini's toolchain change is the story");
  });
});
