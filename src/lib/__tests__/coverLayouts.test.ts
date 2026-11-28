import { describe, expect, it } from "vitest";
import {
  getLayoutPreset,
  LAYOUT_PRESETS,
  parseCoverPills,
  splitTwoToneTitle,
} from "@/lib/coverLayouts";

describe("5:2 cover layout presets (@Tynric_carter style)", () => {
  it("exposes 10 cover layouts with 6 new high-contrast presets first", () => {
    expect(LAYOUT_PRESETS.length).toBe(10);
    const ids = LAYOUT_PRESETS.slice(0, 6).map((l) => l.id);
    expect(ids).toEqual([
      "tier-verdict",
      "outline-pills",
      "dark-app-split",
      "light-logo-split",
      "dark-rings",
      "editorial-grid",
    ]);
  });

  it("splits headlines into two lines for two-tone rendering", () => {
    expect(splitTwoToneTitle("编程 Skill\n从夯到拉")).toEqual([
      "编程 Skill",
      "从夯到拉",
    ]);
    expect(splitTwoToneTitle("你在闲鱼花的钱，全是信息差")).toEqual([
      "你在闲鱼花的钱",
      "全是信息差",
    ]);
    expect(splitTwoToneTitle("你的短剧赚钱了吗")).toEqual([
      "你的短剧",
      "赚钱了吗",
    ]);
  });

  it("parses custom pill labels and falls back to layout defaults", () => {
    expect(parseCoverPills(undefined, "tier-verdict")).toEqual([
      "夯爆了",
      "顶级",
      "人上人",
      "NPC",
      "拉完了",
    ]);
    expect(parseCoverPills("成本账, 收入账 / 回本线", "outline-pills")).toEqual([
      "成本账",
      "收入账",
      "回本线",
    ]);
    expect(parseCoverPills("", "tier-verdict")).toEqual([]);
    expect(getLayoutPreset("dark-app-split").recommendedTheme).toBe(
      "midnight-glow"
    );
  });
});
