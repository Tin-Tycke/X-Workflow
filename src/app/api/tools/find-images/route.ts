import { NextResponse } from "next/server";
import {
  extractImagesFromHtml,
  matchImagesToSections,
  type ExtractedImageCandidate,
} from "@/lib/imageExtract";

interface FindImagesRequest {
  topic: string;
  sourceUrls: Array<{ url: string; title?: string }>;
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
    if (!ct.startsWith("image/")) return null;
    const arr = await res.arrayBuffer();
    // Skip tiny tracking images (< 6KB) or huge > 4MB files
    if (arr.byteLength < 6000 || arr.byteLength > 4_000_000) return null;
    return `data:${ct};base64,${Buffer.from(arr).toString("base64")}`;
  } catch {
    return null;
  }
}

async function fetchWikimediaFallback(
  topic: string
): Promise<ExtractedImageCandidate[]> {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      topic
    )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=1200&format=json`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "X-Workflow/0.3" },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
          }
        >;
      };
    };
    const pages = Object.values(data.query?.pages ?? {});
    const out: ExtractedImageCandidate[] = [];
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      const imgUrl = info?.thumburl || info?.url;
      if (!imgUrl || !info?.mime?.startsWith("image/")) continue;
      if (info.mime.includes("svg")) continue;
      out.push({
        url: imgUrl,
        alt: (p.title || topic).replace(/^File:/i, ""),
        sourceTitle: "Wikimedia Commons",
        sourceUrl: imgUrl,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  let body: FindImagesRequest;
  try {
    body = (await request.json()) as FindImagesRequest;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const urls = (body.sourceUrls ?? [])
    .filter((u) => {
      try {
        const p = new URL(u.url);
        return (
          (p.protocol === "http:" || p.protocol === "https:") &&
          !isBlockedHost(p.hostname)
        );
      } catch {
        return false;
      }
    })
    .slice(0, 8);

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

  if (candidates.length < (body.sections?.length || 3)) {
    const wikiCands = await fetchWikimediaFallback(body.topic || "technology");
    candidates.push(...wikiCands);
  }

  // Deduplicate candidates by URL
  const uniqueMap = new Map<string, ExtractedImageCandidate>();
  for (const c of candidates) {
    if (!uniqueMap.has(c.url)) uniqueMap.set(c.url, c);
  }
  const uniqueCandidates = Array.from(uniqueMap.values()).slice(0, 14);

  // Convert up to 10 candidate images to dataUrls in parallel so they render & export reliably
  const enrichedCandidates: Array<
    ExtractedImageCandidate & { dataUrl: string }
  > = [];

  const fetched = await Promise.allSettled(
    uniqueCandidates.slice(0, 10).map(async (c) => {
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
    enrichedCandidates
  );

  const sectionMatches: Record<
    string,
    { dataUrl: string; caption: string; sourceUrl: string; sourceTitle: string }
  > = {};

  for (const [secId, cand] of Object.entries(matchedMap)) {
    const found = enrichedCandidates.find((e) => e.url === cand.url);
    if (found) {
      sectionMatches[secId] = {
        dataUrl: found.dataUrl,
        caption: `原文配图（${found.sourceTitle}）${
          found.alt && found.alt !== found.sourceTitle ? ` ${found.alt}` : ""
        }`.slice(0, 80),
        sourceUrl: found.sourceUrl,
        sourceTitle: found.sourceTitle,
      };
    }
  }

  return NextResponse.json({
    ok: true,
    candidateCount: enrichedCandidates.length,
    matchedCount: Object.keys(sectionMatches).length,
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
