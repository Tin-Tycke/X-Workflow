import { NextResponse } from "next/server";
import { getDefaultHotTopics, parseRssItems } from "@/lib/research";
import type { HotTopic } from "@/types/workflow";

interface HnHit {
  objectID: string;
  title?: string;
  url?: string;
  points?: number;
  num_comments?: number;
}

interface RedditChild {
  data: {
    id: string;
    title: string;
    permalink: string;
    subreddit_name_prefixed: string;
    score: number;
    num_comments: number;
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();

  const liveTopics: HotTopic[] = [];

  const googleNewsUrl = query
    ? `https://news.google.com/rss/search?q=${encodeURIComponent(
        query
      )}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`
    : `https://news.google.com/rss?hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;

  const hnUrl = query
    ? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
        query
      )}&tags=story&hitsPerPage=4`
    : `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=4`;

  const redditUrl = query
    ? `https://www.reddit.com/search.json?q=${encodeURIComponent(
        query
      )}&sort=hot&limit=3`
    : `https://www.reddit.com/r/popular.json?limit=3`;

  const [newsRes, hnRes, redditRes] = await Promise.allSettled([
    fetch(googleNewsUrl, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": "X-Workflow/0.1" },
    }).then((r) => (r.ok ? r.text() : "")),

    fetch(hnUrl, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),

    fetch(redditUrl, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": "X-Workflow/0.1" },
    }).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (newsRes.status === "fulfilled" && newsRes.value) {
    const rssItems = parseRssItems(newsRes.value, 5);
    for (let i = 0; i < rssItems.length; i++) {
      const item = rssItems[i];
      liveTopics.push({
        id: `news-${i}-${Date.now()}`,
        title: item.title,
        summary: item.source
          ? `新闻来源：${item.source}${item.pubDate ? ` · ${item.pubDate.slice(0, 16)}` : ""}`
          : "全网最新热点资讯",
        tag: query || "全网新闻",
        source: item.source || "Google News",
        url: item.link,
        heat: "最新",
      });
    }
  }

  if (hnRes.status === "fulfilled" && hnRes.value?.hits) {
    for (const hit of hnRes.value.hits as HnHit[]) {
      if (!hit.title) continue;
      liveTopics.push({
        id: `hn-${hit.objectID}`,
        title: hit.title,
        summary: `Hacker News 讨论热度 ${hit.points ?? 0} 赞 · ${
          hit.num_comments ?? 0
        } 条评论`,
        tag: query || "科技与商业",
        source: "Hacker News",
        url:
          hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
        heat: `${hit.points ?? 0}↑`,
      });
    }
  }

  if (redditRes.status === "fulfilled" && redditRes.value?.data?.children) {
    for (const child of redditRes.value.data.children as RedditChild[]) {
      const post = child.data;
      liveTopics.push({
        id: `rd-${post.id}`,
        title: post.title,
        summary: `${post.subreddit_name_prefixed} 热门讨论（${post.score} 赞 · ${post.num_comments} 评论）`,
        tag: query || "社区热议",
        source: "Reddit",
        url: `https://www.reddit.com${post.permalink}`,
        heat: `${post.score}↑`,
      });
    }
  }

  const fallback = getDefaultHotTopics(query);
  const topics =
    liveTopics.length > 0
      ? [...liveTopics.slice(0, 8), ...fallback.slice(0, 2)]
      : fallback;

  return NextResponse.json({
    query,
    liveCount: liveTopics.length,
    topics,
  });
}
