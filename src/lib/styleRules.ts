export const DEFAULT_VOICE_RULES = `总原则
- 只写真实核实过的内容，不编造体验，不编数据
- 第一人称视角，新闻稿也要以我的关注、我的使用、我的判断来写
- 禁用间隔号「·」，分隔用空格

口气
- 说人话，不要 AI 腔，句子短，干练直接
- 禁止铺垫表态，「先说人话」「我把话说满」这类开场一律不要，上来就摆内容

观点
- 每篇必须有判断和争论点，话说满不留余地，产品放在判断后面
- 必须写清有什么用、严重在哪，不能只摆事实和数据
- 新闻类留白，少信息多震惊留悬念；方法类写全

钩子
- 开头先戳读者或先下判断，新闻帖不写成新闻报道

结构排版
- 不要整齐分点和并列排比，机制落到具体场景举例
- 段间留空行，长文为主载体，新闻帖要短，链接放首评
- 结尾用结论收束，不写「我打算……」式表态，文章不用评论区互动式收尾

配图证据
- 只用真实截图，截不到只给链接，绝不文字卡充数
- 对比图只摆数据，无评语无标签无红字；数据多用图不用正文堆数字
- 配图写实像随手拍，同场景拼成一张合图`;

const FORBIDDEN_OPENERS = [
  /^先说人话[：:，,\s]*/gm,
  /^我把话说满[：:，,\s]*/gm,
  /^不得不说[：:，,\s]*/gm,
  /^众所周知[：:，,\s]*/gm,
  /^值得关注的是[：:，,\s]*/gm,
];

const ENGLISH_CLICHE_PATTERNS = [
  /\blet's dive in\b/gi,
  /\bdelve(?: into)?\b/gi,
  /\bit's worth noting(?: that)?\b/gi,
  /\bin today's (?:fast-paced |digital )?world\b/gi,
  /\bin conclusion\b/gi,
  /\bgame[- ]changer\b/gi,
  /\bunlock the potential\b/gi,
  /\bcutting-edge\b/gi,
  /\btapestry\b/gi,
  /\bplethora\b/gi,
  /\bfurthermore\b/gi,
  /\bmoreover\b/gi,
  /\bever-evolving landscape\b/gi,
];

export function sanitizeVoiceText(text: string): string {
  let out = text.replace(/·/g, " ");
  for (const pattern of FORBIDDEN_OPENERS) {
    out = out.replace(pattern, "");
  }
  for (const pattern of ENGLISH_CLICHE_PATTERNS) {
    out = out.replace(pattern, "");
  }
  return out.replace(/[ \t]{2,}/g, " ").replace(/\s+([,.])/g, "$1").trim();
}

export interface VoiceLintWarning {
  rule: string;
  detail: string;
}

export function checkVoiceViolations(text: string): VoiceLintWarning[] {
  const warnings: VoiceLintWarning[] = [];
  if (text.includes("·")) {
    warnings.push({
      rule: "禁用间隔号",
      detail: "正文包含间隔号「·」，建议替换为空格",
    });
  }
  if (/(先说人话|我把话说满|不得不说|值得注意的是|总而言之)/.test(text)) {
    warnings.push({
      rule: "禁止铺垫表态",
      detail: "检测到套话或铺垫开场，建议删除直接给判断",
    });
  }
  if (/(评论区聊聊|你怎么看|欢迎留言|欢迎讨论|我打算)/.test(text)) {
    warnings.push({
      rule: "结尾收束规范",
      detail: "结尾出现互动式提问或「我打算」表态，建议改为冷静结论收束",
    });
  }
  if (
    ENGLISH_CLICHE_PATTERNS.some((pattern) => {
      pattern.lastIndex = 0;
      return pattern.test(text);
    })
  ) {
    warnings.push({
      rule: "英文套话",
      detail: "检测到 delve、dive in、game-changer、in conclusion 一类空话，可一键删掉后重写那一句",
    });
  }
  return warnings;
}
