import { NextResponse } from "next/server";
import { getDefaultHotTopics } from "@/lib/research";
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

  const liveTopics: HotTopic[] = [];

  try {
    const hnUrl = query
      ? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
          query
        )}&tags=story&hitsPerPage=5`
      : `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=5`;

    const res = await fetch(hnUrl, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = (await res.json()) as { hits?: HnHit[] };
      for (const hit of data.hits ?? []) {
        if (!hit.title) continue;
        liveTopics.push({
          id: `hn-${hit.objectID}`,
          title: hit.title,
          summary: `Hacker News 讨论热度 ${hit.points ?? 0} 赞 · ${
            hit.num_comments ?? 0
          } 条评论`,
          tag: query || "科技热点",
          source: "Hacker News",
          url:
            hit.url ||
            `https://news.ycombinator.com/item?id=${hit.objectID}`,
          heat: `${hit.points ?? 0}↑`,
        });
      }
    }
  } catch {
    // Gracefully fall back to curated topics when offline or rate-limited
  }

  const fallback = getDefaultHotTopics(query);
  const topics =
    liveTopics.length > 0
      ? [...liveTopics.slice(0, 4), ...fallback.slice(0, 2)]
      : fallback;

  return NextResponse.json({
    query,
    liveCount: liveTopics.length,
    topics,
  });
}
