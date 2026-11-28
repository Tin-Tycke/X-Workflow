import type { CoverLayout, CoverTheme } from "@/types/workflow";

export interface LayoutPreset {
  id: CoverLayout;
  name: string;
  tag?: string;
  align: "left" | "center";
  recommendedTheme: CoverTheme;
  badgeX: number;
  badgeY: number;
  titleX: number;
  titleY: number;
  titleSize: number;
  subtitleX: number;
  subtitleY: number;
  logoX: number;
  logoY: number;
  logoSize: number;
  defaultPills: string[];
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: "tier-verdict",
    name: "双色大字+五色药丸",
    tag: "同款爆款",
    align: "center",
    recommendedTheme: "pure-white",
    badgeX: 750,
    badgeY: 86,
    titleX: 750,
    titleY: 205,
    titleSize: 78,
    subtitleX: 750,
    subtitleY: 368,
    logoX: 1240,
    logoY: 60,
    logoSize: 120,
    defaultPills: ["夯爆了", "顶级", "人上人", "NPC", "拉完了"],
  },
  {
    id: "outline-pills",
    name: "纯白极简+描边标签",
    tag: "同款干货",
    align: "center",
    recommendedTheme: "pure-white",
    badgeX: 750,
    badgeY: 94,
    titleX: 750,
    titleY: 245,
    titleSize: 80,
    subtitleX: 750,
    subtitleY: 345,
    logoX: 1240,
    logoY: 60,
    logoSize: 120,
    defaultPills: ["成本账", "收入账", "回本线"],
  },
  {
    id: "dark-app-split",
    name: "暗夜左图标+右文案",
    tag: "同款测评",
    align: "left",
    recommendedTheme: "midnight-glow",
    badgeX: 540,
    badgeY: 132,
    titleX: 540,
    titleY: 255,
    titleSize: 68,
    subtitleX: 540,
    subtitleY: 392,
    logoX: 185,
    logoY: 180,
    logoSize: 220,
    defaultPills: ["实测体验", "核心配置", "避坑指南"],
  },
  {
    id: "light-logo-split",
    name: "白底左大字+右徽章",
    tag: "同款攻略",
    align: "left",
    recommendedTheme: "pure-white",
    badgeX: 110,
    badgeY: 118,
    titleX: 110,
    titleY: 245,
    titleSize: 72,
    subtitleX: 110,
    subtitleY: 445,
    logoX: 1080,
    logoY: 180,
    logoSize: 220,
    defaultPills: ["实操流程", "低成本方案"],
  },
  {
    id: "dark-rings",
    name: "暗黑概念环+彩色点",
    tag: "同款深度",
    align: "left",
    recommendedTheme: "obsidian",
    badgeX: 110,
    badgeY: 100,
    titleX: 110,
    titleY: 205,
    titleSize: 66,
    subtitleX: 110,
    subtitleY: 318,
    logoX: 1140,
    logoY: 200,
    logoSize: 180,
    defaultPills: ["Prompt", "Context", "Harness", "Loop"],
  },
  {
    id: "editorial-grid",
    name: "极简网格数据卡",
    tag: "数据对比",
    align: "left",
    recommendedTheme: "pure-white",
    badgeX: 110,
    badgeY: 115,
    titleX: 110,
    titleY: 245,
    titleSize: 66,
    subtitleX: 110,
    subtitleY: 425,
    logoX: 1180,
    logoY: 64,
    logoSize: 110,
    defaultPills: ["一手数据", "真实对比", "结论先行"],
  },
  {
    id: "left-editorial",
    name: "左对齐编辑风",
    align: "left",
    recommendedTheme: "minimal-light",
    badgeX: 120,
    badgeY: 100,
    titleX: 120,
    titleY: 240,
    titleSize: 66,
    subtitleX: 120,
    subtitleY: 430,
    logoX: 1160,
    logoY: 200,
    logoSize: 200,
    defaultPills: [],
  },
  {
    id: "center-hero",
    name: "居中大字报",
    align: "center",
    recommendedTheme: "obsidian",
    badgeX: 750,
    badgeY: 110,
    titleX: 750,
    titleY: 280,
    titleSize: 72,
    subtitleX: 750,
    subtitleY: 420,
    logoX: 1160,
    logoY: 200,
    logoSize: 180,
    defaultPills: [],
  },
  {
    id: "split-card",
    name: "左右分栏",
    align: "left",
    recommendedTheme: "minimal-light",
    badgeX: 100,
    badgeY: 100,
    titleX: 100,
    titleY: 240,
    titleSize: 64,
    subtitleX: 100,
    subtitleY: 430,
    logoX: 1160,
    logoY: 200,
    logoSize: 200,
    defaultPills: [],
  },
  {
    id: "minimal-quote",
    name: "极简留白金句",
    align: "left",
    recommendedTheme: "minimal-light",
    badgeX: 100,
    badgeY: 100,
    titleX: 100,
    titleY: 240,
    titleSize: 66,
    subtitleX: 100,
    subtitleY: 430,
    logoX: 1160,
    logoY: 200,
    logoSize: 180,
    defaultPills: [],
  },
];

export const TIER_PILL_COLORS = [
  "#E04F3E", // coral red (夯爆了)
  "#EB7A34", // warm orange (顶级)
  "#E5A93B", // amber gold (人上人)
  "#6B7D93", // slate blue-gray (NPC)
  "#3F434A", // charcoal gray (拉完了)
];

export const RING_DOT_COLORS = [
  "#F97316", // orange
  "#22C55E", // green
  "#EC4899", // magenta
  "#8B5CF6", // purple
];

export function getLayoutPreset(layout: CoverLayout): LayoutPreset {
  return (
    LAYOUT_PRESETS.find((l) => l.id === layout) ?? LAYOUT_PRESETS[0]
  );
}

/**
 * Splits a headline into 2 lines for high-contrast two-tone rendering
 * (e.g., "编程 Skill 从夯到拉" -> ["编程 Skill", "从夯到拉"]).
 */
export function splitTwoToneTitle(raw: string): [string, string] {
  const clean = raw.trim();
  if (!clean) return ["", ""];

  if (clean.includes("\n")) {
    const parts = clean.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    return [parts[0] ?? "", parts.slice(1).join(" ")];
  }

  // Prefer natural punctuation or space split near the middle
  const punctSplit = clean.split(/[，,：:｜|]/).map((s) => s.trim()).filter(Boolean);
  if (punctSplit.length >= 2) {
    return [punctSplit[0], punctSplit.slice(1).join(" ")];
  }

  const spaceSplit = clean.split(/\s+/).filter(Boolean);
  if (spaceSplit.length >= 2) {
    const mid = Math.ceil(spaceSplit.length / 2);
    return [spaceSplit.slice(0, mid).join(" "), spaceSplit.slice(mid).join(" ")];
  }

  const chars = Array.from(clean);
  if (chars.length <= 6) return [clean, ""];
  const cut = Math.ceil(chars.length / 2);
  return [chars.slice(0, cut).join(""), chars.slice(cut).join("")];
}

export function parseCoverPills(
  raw: string | undefined,
  layout: CoverLayout
): string[] {
  const trimmed = (raw ?? "").trim();
  if (trimmed) {
    return trimmed
      .split(/[\s,，/、|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
  }
  return getLayoutPreset(layout).defaultPills;
}
