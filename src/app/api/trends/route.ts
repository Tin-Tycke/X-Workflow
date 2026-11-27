import { NextResponse } from "next/server";
import { getDefaultHotTopics, parseRssItems } from "@/lib/research";
import { getRssSources, type SourceCategory } from "@/lib/sources";
import type { HotTopic } from "@/types/workflow";

interface HnHit {
  objectID: string;
  title?: string;
  url?: string;
  points?: number;
  num_comments?: number;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "all") as
    | SourceCategory
    | "all";

  const rssSources = getRssSources().filter(
    (s) => category === "all" || s.category === category
  );

  const liveTopics: HotTopic[] = [];

  const rssPromises = rssSources.map(async (src) => {
    if (!src.rssUrl) return [] as HotTopic[];
    try {
      const res = await fetch(src.rssUrl, {
        signal: AbortSignal.timeout(4500),
        headers: { "User-Agent": "X-Workflow/0.2" },
      });
      if (!res.ok) return [] as HotTopic[];
      const xml = await res.text();
      const parsed = parseRssItems(xml, 4);
      return parsed.map((item, idx) => ({
        id: `rss-${src.id}-${idx}`,
        title: item.title.replace(/·/g, " "),
        summary: (
          item.summary ||
          `${src.name} 最新文章 ${item.pubDate ? item.pubDate.slice(0, 16) : ""}`
        ).replace(/·/g, " "),
        tag: src.categoryLabel,
        source: src.name,
        category: src.category,
        url: item.link || src.url,
        heat: src.categoryLabel,
      }));
    } catch {
      return [] as HotTopic[];
    }
  });

  const hnPromise = (async (): Promise<HotTopic[]> => {
    if (category !== "all" && category !== "leaderboards") return [];
    try {
      const hnUrl = query
        ? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
            query
          )}&tags=story&hitsPerPage=5`
        : `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=5`;
      const res = await fetch(hnUrl, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { hits?: HnHit[] };
      return (data.hits ?? [])
        .filter((h) => Boolean(h.title))
        .map((hit) => ({
          id: `hn-${hit.objectID}`,
          title: (hit.title ?? "").replace(/·/g, " "),
          summary: `Hacker News ${hit.points ?? 0} 赞 ${hit.num_comments ?? 0} 评论`,
          tag: "数据榜单",
          source: "Hacker News",
          category: "leaderboards" as const,
          url:
            hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
          heat: `${hit.points ?? 0}↑`,
        }));
    } catch {
      return [];
    }
  })();

  const googleNewsPromise = (async (): Promise<HotTopic[]> => {
    if (!query) return [];
    try {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
        query
      )}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(4500),
        headers: { "User-Agent": "X-Workflow/0.2" },
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseRssItems(xml, 5).map((item, idx) => ({
        id: `gnews-${idx}-${Date.now()}`,
        title: item.title.replace(/·/g, " "),
        summary: item.source
          ? `新闻出处 ${item.source} ${item.pubDate ? item.pubDate.slice(0, 16) : ""}`
          : "最新公开报道",
        tag: "快讯媒体",
        source: item.source || "Google News",
        category: "flash-media" as const,
        url: item.link,
        heat: "快讯",
      }));
    } catch {
      return [];
    }
  })();

  const settled = await Promise.allSettled([
    ...rssPromises,
    hnPromise,
    googleNewsPromise,
  ]);

  for (const res of settled) {
    if (res.status === "fulfilled" && res.value.length > 0) {
      liveTopics.push(...res.value);
    }
  }

  const qLower = query.toLowerCase();
  const filteredLive = qLower
    ? liveTopics.filter(
        (t) =>
          t.title.toLowerCase().includes(qLower) ||
          t.summary.toLowerCase().includes(qLower) ||
          t.source.toLowerCase().includes(qLower)
      )
    : liveTopics;

  const fallbackAll = getDefaultHotTopics(query).filter(
    (t) => category === "all" || t.category === category
  );

  // Deduplicate by title
  const seen = new Set<string>();
  const combined: HotTopic[] = [];
  for (const item of [...filteredLive, ...liveTopics, ...fallbackAll]) {
    const key = item.title.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
    if (combined.length >= 16) break;
  }

  return NextResponse.json({
    query,
    category,
    liveCount: liveTopics.length,
    topics: combined,
  });
}
