export interface ExtractedImageCandidate {
  url: string;
  alt: string;
  sourceTitle: string;
  sourceUrl: string;
}

const IGNORED_URL_PATTERNS =
  /(favicon|logo|wordmark|brand[-_]?mark|icon|avatar|author|headshot|profile|sprite|badge|emoji|pixel|tracking|1x1|blank\.gif|placeholder|social[-_]?share|default[-_]?share|og[-_]?image|twitter[-_]?card|\.svg(\?|$))/i;

const IGNORED_ALT_PATTERNS =
  /\b(logo|wordmark|brand|icon|avatar|favicon|profile picture|headshot)\b/i;

function resolveUrl(raw: string, baseUrl: string): string | null {
  const cleaned = raw.trim().replace(/&amp;/g, "&");
  if (!cleaned || cleaned.startsWith("data:")) return null;
  try {
    const resolved = new URL(cleaned, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    if (IGNORED_URL_PATTERNS.test(resolved.href)) return null;
    return resolved.href;
  } catch {
    return null;
  }
}

/**
 * Extracts only genuine in-article content images (charts, diagrams, UI screenshots)
 * from <img> tags. Intentionally skips og:image / twitter:image social cards because
 * media sites almost always put generic company logos there.
 */
export function extractImagesFromHtml(
  html: string,
  sourceUrl: string,
  sourceTitle = ""
): ExtractedImageCandidate[] {
  const results: ExtractedImageCandidate[] = [];
  const seen = new Set<string>();

  const pushUnique = (rawUrl: string | undefined, alt: string) => {
    if (!rawUrl) return;
    // Keep full caption text intact without mid-word truncation
    const cleanAlt = alt.replace(/\s+/g, " ").trim();
    if (cleanAlt && IGNORED_ALT_PATTERNS.test(cleanAlt)) return;
    const resolved = resolveUrl(rawUrl, sourceUrl);
    if (!resolved || seen.has(resolved)) return;
    seen.add(resolved);
    results.push({
      url: resolved,
      alt: cleanAlt || sourceTitle || "原文正文配图",
      sourceTitle: sourceTitle || new URL(sourceUrl).hostname,
      sourceUrl,
    });
  };

  // Focus on <article> or <main> body when available to avoid nav/footer/sidebar logos
  const mainMatch =
    html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i) ||
    html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i);
  const scopeHtml = mainMatch ? mainMatch[0] : html;

  const imgRegex = /<img\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = imgRegex.exec(scopeHtml)) !== null && results.length < 12) {
    const tag = match[0];
    const srcMatch =
      tag.match(/\bsrc=["']([^"']+)["']/i) ||
      tag.match(/\bdata-src=["']([^"']+)["']/i);
    if (!srcMatch) continue;
    const altMatch = tag.match(/\balt=["']([^"']*)["']/i);
    const widthMatch = tag.match(/\bwidth=["']?(\d+)/i);
    const heightMatch = tag.match(/\bheight=["']?(\d+)/i);
    if (widthMatch && Number(widthMatch[1]) < 240) continue;
    if (heightMatch && Number(heightMatch[1]) < 140) continue;
    pushUnique(srcMatch[1], altMatch?.[1] || "");
  }

  return results;
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "have",
  "are",
  "was",
  "were",
  "will",
  "about",
  "your",
  "more",
  "what",
  "when",
  "how",
  "why",
  "new",
  "news",
  "blog",
  "post",
  "article",
  "image",
  "photo",
  "原文",
  "配图",
  "正文",
  "我们",
  "一个",
  "可以",
  "这个",
  "什么",
]);

export function extractTopicKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  const latin = lower
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  const cjkChunks = lower.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  const cjkTokens: string[] = [];
  for (const chunk of cjkChunks) {
    if (!STOP_WORDS.has(chunk)) cjkTokens.push(chunk);
    if (chunk.length > 2) {
      for (let i = 0; i <= chunk.length - 2; i++) {
        const bg = chunk.slice(i, i + 2);
        if (!STOP_WORDS.has(bg)) cjkTokens.push(bg);
      }
    }
  }
  return Array.from(new Set([...latin, ...cjkTokens])).slice(0, 40);
}

/**
 * Checks whether a source URL / title is genuinely relevant to the article topic
 * (or matches the article's explicit primary source URL).
 */
export function isSourceRelevantToTopic(params: {
  url?: string;
  title?: string;
  topicContext: string;
  primaryUrl?: string;
}): boolean {
  const { url = "", title = "", topicContext, primaryUrl } = params;
  const cleanUrl = url.trim();
  if (cleanUrl && /news\.google\.com\/rss\/articles/i.test(cleanUrl)) {
    return false;
  }
  if (primaryUrl && cleanUrl && cleanUrl === primaryUrl.trim()) {
    return true;
  }
  const keywords = extractTopicKeywords(topicContext);
  if (keywords.length === 0) return true;
  const haystack = `${cleanUrl} ${title}`.toLowerCase();
  let hits = 0;
  for (const kw of keywords) {
    if (haystack.includes(kw)) hits += 1;
  }
  return hits >= 1;
}

/**
 * Strictly matches images only when they actually explain the section or topic.
 * Never force-fills unrelated images or logos — better to leave a section without
 * an image than attach an irrelevant brand logo.
 */
export function matchImagesToSections(
  sections: Array<{ id: string; heading: string; content: string }>,
  candidates: ExtractedImageCandidate[],
  topicContext = ""
): Record<string, ExtractedImageCandidate> {
  const assignments: Record<string, ExtractedImageCandidate> = {};
  if (candidates.length === 0) return assignments;

  const topicTokens = extractTopicKeywords(topicContext);
  const usedUrls = new Set<string>();

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const secTokens = extractTopicKeywords(`${sec.heading} ${sec.content}`);

    let best: ExtractedImageCandidate | null = null;
    let bestScore = 0;

    for (const cand of candidates) {
      if (usedUrls.has(cand.url)) continue;
      const candText = `${cand.alt} ${cand.sourceTitle} ${cand.url}`.toLowerCase();

      let score = 0;
      for (const tok of secTokens) {
        if (candText.includes(tok)) score += 3;
      }
      for (const tok of topicTokens) {
        if (candText.includes(tok)) score += 1;
      }

      // Require real semantic overlap (>= 3 points) so unrelated images are never attached
      if (score >= 3 && score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    if (best) {
      usedUrls.add(best.url);
      assignments[sec.id] = best;
    }
  }

  return assignments;
}
