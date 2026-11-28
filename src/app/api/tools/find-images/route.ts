import { NextResponse } from "next/server";
import {
  extractImagesFromHtml,
  isSourceRelevantToTopic,
  matchImagesToSections,
  type ExtractedImageCandidate,
} from "@/lib/imageExtract";

interface FindImagesRequest {
  topic: string;
  primaryUrl?: string;
  sourceUrls: Array<{ url: string; title?: string; primary?: boolean }>;
  sections: Array<{ id: string; heading: string; content: string }>;
}

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower.startsWith("10.") ||
    lower.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(lower)
  );
}

async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const parsed = new URL(url);
    if (isBlockedHost(parsed.hostname)) return null;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      headers: { "User-Agent": "X-Workflow-ImageFetcher/0.3" },
    });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").split(";")[0].trim();
    if (!ct.startsWith("image/") || ct.includes("svg")) return null;
    const arr = await res.arrayBuffer();
    // Skip tiny icons (< 12KB) or huge > 4MB files
    if (arr.byteLength < 12_000 || arr.byteLength > 4_000_000) return null;
    return `data:${ct};base64,${Buffer.from(arr).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: FindImagesRequest;
  try {
    body = (await request.json()) as FindImagesRequest;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  // Strictly allow ONLY the article's primary source(s) or URLs directly relevant to the topic
  const urls = (body.sourceUrls ?? [])
    .filter((u) => {
      try {
        const p = new URL(u.url);
        if (p.hostname.includes("news.google.com")) return false;
        if (
          (p.protocol !== "http:" && p.protocol !== "https:") ||
          isBlockedHost(p.hostname)
        ) {
          return false;
        }
        if (u.primary) return true;
        return isSourceRelevantToTopic({
          url: u.url,
          title: u.title,
          topicContext: body.topic || "",
          primaryUrl: body.primaryUrl,
        });
      } catch {
        return false;
      }
    })
    .slice(0, 2);

  const candidates: ExtractedImageCandidate[] = [];

  const pageResults = await Promise.allSettled(
    urls.map(async (entry) => {
      const res = await fetch(entry.url, {
        signal: AbortSignal.timeout(5500),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (!res.ok) return [] as ExtractedImageCandidate[];
      const html = await res.text();
      return extractImagesFromHtml(html, entry.url, entry.title || "");
    })
  );

  for (const r of pageResults) {
    if (r.status === "fulfilled" && r.value.length > 0) {
      candidates.push(...r.value);
    }
  }

  // Deduplicate candidates by URL
  const uniqueMap = new Map<string, ExtractedImageCandidate>();
  for (const c of candidates) {
    if (!uniqueMap.has(c.url)) uniqueMap.set(c.url, c);
  }
  const uniqueCandidates = Array.from(uniqueMap.values()).slice(0, 10);

  const enrichedCandidates: Array<
    ExtractedImageCandidate & { dataUrl: string }
  > = [];

  const fetched = await Promise.allSettled(
    uniqueCandidates.map(async (c) => {
      const dataUrl = await fetchImageAsDataUrl(c.url);
      if (!dataUrl) return null;
      return { ...c, dataUrl };
    })
  );

  for (const r of fetched) {
    if (r.status === "fulfilled" && r.value) {
      enrichedCandidates.push(r.value);
    }
  }

  const matchedMap = matchImagesToSections(
    body.sections ?? [],
    enrichedCandidates,
    body.topic || ""
  );

  const sectionMatches: Record<
    string,
    { dataUrl: string; caption: string; sourceUrl: string; sourceTitle: string }
  > = {};

  for (const [secId, cand] of Object.entries(matchedMap)) {
    const found = enrichedCandidates.find((e) => e.url === cand.url);
    if (found) {
      // Store full caption without truncating mid-word
      const fullCaption =
        found.alt && found.alt !== found.sourceTitle
          ? `${found.sourceTitle}：${found.alt}`
          : `原文配图（${found.sourceTitle}）`;
      sectionMatches[secId] = {
        dataUrl: found.dataUrl,
        caption: fullCaption,
        sourceUrl: found.sourceUrl,
        sourceTitle: found.sourceTitle,
      };
    }
  }

  const matchedCount = Object.keys(sectionMatches).length;

  return NextResponse.json({
    ok: true,
    candidateCount: enrichedCandidates.length,
    matchedCount,
    message:
      matchedCount === 0
        ? "未在原文中找到能直接解释正文内容的合适配图（已过滤厂商 Logo 与不相关图，宁缺毋滥）"
        : `已从原文匹配到 ${matchedCount} 张可解释正文的配图，请审核`,
    sectionMatches,
    candidates: enrichedCandidates.map((c) => ({
      url: c.url,
      alt: c.alt,
      sourceTitle: c.sourceTitle,
      sourceUrl: c.sourceUrl,
      dataUrl: c.dataUrl,
    })),
  });
}
