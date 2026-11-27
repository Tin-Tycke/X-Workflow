export interface ExtractedImageCandidate {
  url: string;
  alt: string;
  sourceTitle: string;
  sourceUrl: string;
}

const IGNORED_PATTERNS =
  /(favicon|logo|icon|avatar|sprite|badge|emoji|pixel|tracking|1x1|blank\.gif|\.svg(\?|$))/i;

function resolveUrl(raw: string, baseUrl: string): string | null {
  const cleaned = raw.trim().replace(/&amp;/g, "&");
  if (!cleaned || cleaned.startsWith("data:")) return null;
  try {
    const resolved = new URL(cleaned, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    if (IGNORED_PATTERNS.test(resolved.href)) return null;
    return resolved.href;
  } catch {
    return null;
  }
}

export function extractImagesFromHtml(
  html: string,
  sourceUrl: string,
  sourceTitle = ""
): ExtractedImageCandidate[] {
  const results: ExtractedImageCandidate[] = [];
  const seen = new Set<string>();

  const pushUnique = (rawUrl: string | undefined, alt: string) => {
    if (!rawUrl) return;
    const resolved = resolveUrl(rawUrl, sourceUrl);
    if (!resolved || seen.has(resolved)) return;
    seen.add(resolved);
    results.push({
      url: resolved,
      alt: alt.replace(/\s+/g, " ").trim().slice(0, 120),
      sourceTitle: sourceTitle || new URL(sourceUrl).hostname,
      sourceUrl,
    });
  };

  // 1. og:image and twitter:image (usually the highest quality editorial hero image)
  const metaRegex =
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image(?::src)?)["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const tag = match[0];
    const contentMatch = tag.match(/content=["']([^"']+)["']/i);
    if (contentMatch) {
      pushUnique(contentMatch[1], sourceTitle || "原文头图");
    }
  }

  // 2. Article <img> tags
  const imgRegex = /<img\b[^>]*>/gi;
  while ((match = imgRegex.exec(html)) !== null && results.length < 12) {
    const tag = match[0];
    const srcMatch =
      tag.match(/\bsrc=["']([^"']+)["']/i) ||
      tag.match(/\bdata-src=["']([^"']+)["']/i);
    if (!srcMatch) continue;
    const altMatch = tag.match(/\balt=["']([^"']*)["']/i);
    const widthMatch = tag.match(/\bwidth=["']?(\d+)/i);
    if (widthMatch && Number(widthMatch[1]) < 160) continue;
    pushUnique(srcMatch[1], altMatch?.[1] || sourceTitle || "原文配图");
  }

  return results;
}

export function matchImagesToSections(
  sections: Array<{ id: string; heading: string; content: string }>,
  candidates: ExtractedImageCandidate[]
): Record<string, ExtractedImageCandidate> {
  const assignments: Record<string, ExtractedImageCandidate> = {};
  if (candidates.length === 0) return assignments;

  const usedUrls = new Set<string>();

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const secText = `${sec.heading} ${sec.content}`.toLowerCase();
    const tokens = secText
      .split(/[\s,，。！？:：/()（）\-]+/)
      .filter((t) => t.length >= 2)
      .slice(0, 20);

    let best: ExtractedImageCandidate | null = null;
    let bestScore = -1;

    for (const cand of candidates) {
      if (usedUrls.has(cand.url)) continue;
      const candText = `${cand.alt} ${cand.sourceTitle}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (candText.includes(tok)) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    // If all unused had score 0, still assign next unused candidate cleanly
    if (!best) {
      best = candidates.find((c) => !usedUrls.has(c.url)) ?? null;
    }

    if (best) {
      usedUrls.add(best.url);
      assignments[sec.id] = best;
    }
  }

  return assignments;
}
