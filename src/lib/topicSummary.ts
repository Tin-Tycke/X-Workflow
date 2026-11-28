export function stripHtmlAndNoise(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/·/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildCleanFallbackSummary(
  title: string,
  summary?: string
): string {
  const cleanTitle = stripHtmlAndNoise(title);
  const cleanSummary = stripHtmlAndNoise(summary);

  // If summary exists and is not just repeating the title, use a concise snippet
  if (
    cleanSummary &&
    cleanSummary.toLowerCase() !== cleanTitle.toLowerCase() &&
    !cleanSummary.toLowerCase().startsWith(cleanTitle.toLowerCase().slice(0, 32))
  ) {
    return cleanSummary.length > 90
      ? `${cleanSummary.slice(0, 90)}…`
      : cleanSummary;
  }

  return cleanTitle;
}

export function needsChineseTranslation(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const zhCount = (trimmed.match(/[\u4e00-\u9fa5]/g) ?? []).length;
  const latinCount = (trimmed.match(/[a-zA-Z]/g) ?? []).length;
  // Translate when predominantly non-Chinese (e.g. English headlines/summaries)
  return latinCount > 6 && zhCount < 4;
}

/**
 * Translates a single English headline or brief summary into concise Chinese
 * using Google's public gtx endpoint (no API key needed, bounded timeout).
 * Returns null on network failure so caller can fall back cleanly.
 */
export async function translateSingleToZh(
  text: string,
  timeoutMs = 2500
): Promise<string | null> {
  const clean = stripHtmlAndNoise(text).slice(0, 220);
  if (!clean) return null;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(
      clean
    )}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": "X-Workflow/0.3" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const translated = (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
      .join("")
      .replace(/·/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return translated || null;
  } catch {
    return null;
  }
}
