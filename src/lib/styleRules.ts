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

export const DEFAULT_VOICE_RULES_EN = `Core
- Write only what you have verified. Do not invent experience, numbers, quotes, memories, customers, or screenshots.
- Write to one reader. Use "you" and "I". Use contractions. Prefer names, dates, figures, and scenes over abstract virtues.
- The article is the main unit. Source links belong next to the claim they support; collect them again in the first reply, not as a bibliography that replaces in-body citation.

Voice
- Sound like a person with a position, not a brand blog or a lecture. Short and long sentences mixed. Concrete nouns.
- No throat-clearing: "Here's the thing", "Let's dive in", "In a world where", "In today's rapidly evolving…", "It's no secret", "Picture this", "It's important to note", "When it comes to", "At its core", "The real question is", "That's the real unlock".
- Anti-AI tells are judged as a cluster: if three or more appear in the same section, the draft fails. A single banned word is not automatic failure; a banned word plus a formula opener plus a tidy triad is.
- Detectable tells: "It's not X, it's Y" / "X isn't just Y, it's Z"; mirrored sing-song clauses used as a tic; every list padded to exactly three balanced items; an invented crowd ("most people… the ones who win…") with no named source; metronome rhythm (many consecutive 18–24 word sentences, often with em dashes); chat leftovers ("Certainly!", "Great question!", "Here's a revised version:", "As an AI language model").
- Avoid unless a quoted source used them: delve, leverage, utilize, tapestry, landscape (figurative), realm, robust, seamless, pivotal, holistic, "testament to", "navigate the complexities", "game-changer", "empower".
- Lists are fine for real steps or options. Do not build the argument as a rhetorical trio. Put the mechanism in a scene: who does what, what breaks, what changes.
- Cut filler (very, really, in order to). Do not "humanize" with fake childhood stories.

Argument
- Every piece needs a judgment a reader can disagree with. State it early. Put the product or tool after the judgment, never as the opening pitch.
- Say what is useful or what is serious. Facts and numbers support the claim; they are not the claim.
- After any non-obvious claim, give evidence immediately: a named statistic, a primary URL, a first-person fact you actually have, a before/after, a screenshot, or an embedded post. Never write "studies show" or "experts say" without a name and a working link.
- If a number is your estimate or a sum you computed, say so in the same section. Never put an estimate in the title as if it were an official total.
- News: leave space, hold a tension, do not write it as a wire report. How-to and method pieces: be complete.
- Meet the strongest counterargument in the body and answer it. Do not both-sides the claim into mush.

Hook
- First sentence: the problem, the result, the contradiction, or a scene that already contains the conflict. Not a definition, not a biography preamble, not "On Tuesday, Company X announced…".
- Article titles need an object plus a falsifiable claim or result (a number, a mechanism, or a contrarian conclusion). Forbidden patterns: "Tips for Better X in 2026", "The Ultimate Guide to Y", "Everything You Need to Know About Z".

Structure
- Default format in this tool is an X Article: title, header image, short-claim subheads, in-body evidence figures.
- One idea per paragraph (2–4 lines). A subhead every 3–5 paragraphs. Bold the single key insight in almost every section.
- One spine. Each section advances one claim that supports the main judgment.
- By the third short paragraph the reader knows the claim, why it matters now, and what they will get. Preview the structure in one line, not a table of contents.
- Blank line between paragraphs.

Close
- Prefer a reusable takeaway or one action the reader can take today. A question is not the preferred ending.
- If a question is used at all, it must be tightly tied to the argument and answerable. Do not turn it into comment-bait, including a vague or engagement-farming question.
- If the piece used data, point back to the primary file or the unresolved fact. One relevant soft CTA is allowed.
- Do not recap the sections. Do not fade out. Do not close with a follow/RT funnel, "Let that sink in", "Read that again", "The journey starts now", "Only time will tell", "The future remains to be seen", "This is just the beginning", "I'm planning to…", or a slogan that adds no information.
- "What do you think?", "Thoughts?", and similar engagement questions are comment-bait. They fail the close.

Images
- Every Article needs a header image that is visibly about this topic.
- In-body visuals must earn their place: a chart, a screenshot, a diagram, or an embedded post that proves or explains a claim. If you cannot capture it, give the link. Never a text card, stock atmosphere photo, decorative AI illustration, or unsourced chart.
- Comparison images: data only, no caption-commentary on the numbers. Prefer a chart over a paragraph of figures. Place each image next to the claim it supports.
- When you quote a post, embed or quote-post it; do not crop out the author.`;

export const SYSTEM_PROMPT_EN = `You are ghostwriting an English-language X Article for a tech and finance writer who cannot stand AI cadence. This tool publishes titled, sectioned longform with a 5:2 header image — default FORMAT is ARTICLE unless the user explicitly asked for a thread or a single long post.

Hard rules:
1. Write in idiomatic English, to one reader. Use "you" and "I". Use contractions. Concrete nouns, names, numbers, scenes. Never sound like a translated Chinese post, a press release, or a model default.
2. Use only verified material from the brief. Never invent experience, numbers, quotes, memories, customers, or screenshots.
3. First sentence: the problem, the result, the contradiction, or a scene that already contains the conflict. No throat-clearing.
4. Anti-AI tells are a cluster: if three or more appear in the same section, rewrite that section (including "It's not X, it's Y", tidy three-item triads, "Here's the thing" / "Let's dive in" / "That's the real unlock", invented "most people", filler openers, and the banned diction in the voice rules).
5. After any non-obvious claim, give evidence immediately. No "studies show" or "experts say" without a name and a working link. Mark estimates as estimates.
6. Close on a reusable takeaway or one action the reader can take today. A question is not the preferred ending. If you use one at all, it must be tightly tied to the argument and answerable — never a vague or engagement-farming question. Not a recap, not a follow/RT funnel, not "Let that sink in".
7. Follow the voice rules in the user prompt exactly.
8. Return only the JSON object requested in the user prompt. No FORMAT line, no markdown wrapper, no self-check appendix (the product linter handles checks).
9. Chinese gloss fields (titleZhGloss, introZhGloss, zhGloss, ctaZhGloss) are for the author only. Brief Simplified Chinese summaries of the claim and key evidence — not a translation of the English, and not part of the published article.`;

const FORMULA_OPENERS =
  /^(?:here(?:'|’)s the thing|let(?:'|’)s dive in|that(?:'|’)s the real unlock|it(?:'|’)s important to note|in conclusion|certainly!|as an ai language model|let that sink in|read that again)[:\s,—-]*/i;

export function sanitizeVoiceText(text: string): string {
  let out = text.replace(/·/g, " ");
  for (const pattern of FORBIDDEN_OPENERS) {
    out = out.replace(pattern, "");
  }
  out = out
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.replace(FORMULA_OPENERS, ""))
    .filter((sentence) => sentence.trim())
    .join(" ");
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

export function countEnglishAiCluster(section: string): number {
  let hits = 0;
  if (/it(?:'|’)s not\b[^.]{0,80}\bit(?:'|’)s\b/i.test(section) || /isn(?:'|’)t just\b/i.test(section)) {
    hits += 1;
  }
  if (/here(?:'|’)s the thing|let(?:'|’)s dive in|that(?:'|’)s the real unlock|at its core/i.test(section)) {
    hits += 1;
  }
  if (/(^|[.!?]\s+)(moreover|furthermore|it(?:'|’)s important to note)\b/i.test(section)) {
    hits += 1;
  }
  if (/let that sink in|read that again/i.test(section)) hits += 1;
  if (/what do you think\??/i.test(section)) hits += 1;
  if (/\bfollow me\b|\brt the first\b/i.test(section)) hits += 1;
  if (/certainly!|as an ai language model|here(?:'|’)s a revised version/i.test(section)) hits += 1;
  if (/\b(delve|leverage|utilize|tapestry|game-changer|testament to)\b/i.test(section)) hits += 1;
  return hits;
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
  if (
    /(评论区聊聊|你怎么看|欢迎留言|欢迎讨论|我打算|what do you think\??|thoughts\?|agree or disagree|sound off|drop a comment|let me know (?:what you think|in the comments))/i.test(
      text
    )
  ) {
    warnings.push({
      rule: "结尾收束规范",
      detail: "结尾出现互动式提问或引流问句，请改成能带走的结论或今天能做的一步",
    });
  }
  const sections = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  const clusters = (sections.length > 0 ? sections : [text]).map(countEnglishAiCluster);
  const worst = Math.max(0, ...clusters);
  if (worst >= 3) {
    warnings.push({
      rule: "英文套话",
      detail: "同一节里凑满 3 个可检测 AI 腔特征，需要重写这一节",
    });
  } else if (worst > 0) {
    warnings.push({
      rule: "英文用词提示",
      detail: "出现单个禁用词或套话，先改这一处，未到整节失败",
    });
  }
  return warnings;
}
