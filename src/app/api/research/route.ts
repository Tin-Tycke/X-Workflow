import { NextResponse } from "next/server";
import { parseRssItems } from "@/lib/research";
import { getRssSources } from "@/lib/sources";
import type { IntelItem } from "@/types/workflow";

interface HnHit {
  objectID: string;
  title?: string;
  url?: string;
  points?: number;
  num_comments?: number;
  author?: string;
}

interface GithubRepo {
  id: number;
  full_name: string;
  description?: string | null;
  html_url: string;
  stargazers_count: number;
  language?: string | null;
}

interface RedditChild {
  data: {
    id: string;
    title: string;
    selftext?: string;
    permalink: string;
    subreddit_name_prefixed: string;
    score: number;
    num_comments: number;
  };
}

export async function POST(request: Request) {
  let body: { query?: string; topic?: string; angle?: string } = {};
  try {
    body = (await request.json()) as {
      query?: string;
      topic?: string;
      angle?: string;
    };
  } catch {
    body = {};
  }

  const searchTerm = (body.query || body.topic || "AI").trim();
  const qLower = searchTerm.toLowerCase();
  const items: IntelItem[] = [];

  const rssSources = getRssSources();

  const curatedRssPromises = rssSources.map(async (src) => {
    if (!src.rssUrl) return [] as IntelItem[];
    try {
      const res = await fetch(src.rssUrl, {
        signal: AbortSignal.timeout(4500),
        headers: { "User-Agent": "X-Workflow/0.2" },
      });
      if (!res.ok) return [] as IntelItem[];
      const xml = await res.text();
      const parsed = parseRssItems(xml, 5);
      return parsed
        .filter(
          (p) =>
            p.title.toLowerCase().includes(qLower) ||
            (p.summary ?? "").toLowerCase().includes(qLower) ||
            qLower.split(/\s+/).some((w) => w.length > 2 && p.title.toLowerCase().includes(w))
        )
        .map((p, idx) => ({
          id: `intel-rss-${src.id}-${idx}`,
          source: "新闻资讯" as const,
          title: p.title.replace(/·/g, " "),
          snippet: (p.summary || `${src.name} 原始报道`).replace(/·/g, " "),
          url: p.link || src.url,
          meta: src.name,
          selected: true,
        }));
    } catch {
      return [] as IntelItem[];
    }
  });

  const [newsRes, hnResult, redditResult, ghResult, ...rssSettled] =
    await Promise.allSettled([
      fetch(
        `https://news.google.com/rss/search?q=${encodeURIComponent(
          searchTerm
        )}&hl=en-US&gl=US&ceid=US:en`,
        {
          signal: AbortSignal.timeout(5000),
          headers: { "User-Agent": "X-Workflow/0.2" },
        }
      ).then((r) => (r.ok ? r.text() : "")),

      fetch(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
          searchTerm
        )}&tags=story&hitsPerPage=5`,
        { signal: AbortSignal.timeout(5000) }
      ).then((r) => (r.ok ? r.json() : null)),

      fetch(
        `https://www.reddit.com/search.json?q=${encodeURIComponent(
          searchTerm
        )}&sort=relevance&limit=4`,
        {
          signal: AbortSignal.timeout(5000),
          headers: { "User-Agent": "X-Workflow/0.2" },
        }
      ).then((r) => (r.ok ? r.json() : null)),

      fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(
          searchTerm
        )}&sort=stars&order=desc&per_page=3`,
        {
          signal: AbortSignal.timeout(5000),
          headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "X-Workflow-Local-App",
          },
        }
      ).then((r) => (r.ok ? r.json() : null)),

      ...curatedRssPromises,
    ]);

  for (const r of rssSettled) {
    if (r.status === "fulfilled" && r.value.length > 0) {
      items.push(...r.value);
    }
  }

  if (newsRes.status === "fulfilled" && newsRes.value) {
    const rssItems = parseRssItems(newsRes.value, 6);
    for (let i = 0; i < rssItems.length; i++) {
      const n = rssItems[i];
      items.push({
        id: `intel-gnews-${i}-${Date.now()}`,
        source: "新闻资讯",
        title: n.title.replace(/·/g, " "),
        snippet: n.source
          ? `媒体报道 ${n.source} ${n.pubDate ? n.pubDate.slice(0, 16) : ""}`
          : "公开新闻报道",
        url: n.link,
        meta: n.source || "Google News",
        selected: true,
      });
    }
  }

  if (hnResult.status === "fulfilled" && hnResult.value?.hits) {
    for (const hit of hnResult.value.hits as HnHit[]) {
      if (!hit.title) continue;
      items.push({
        id: `intel-hn-${hit.objectID}`,
        source: "Hacker News",
        title: hit.title.replace(/·/g, " "),
        snippet: `Hacker News ${hit.points ?? 0} 分 ${hit.num_comments ?? 0} 讨论`,
        url:
          hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
        meta: `${hit.points ?? 0} pts`,
        selected: true,
      });
    }
  }

  if (redditResult.status === "fulfilled" && redditResult.value?.data?.children) {
    for (const child of redditResult.value.data.children as RedditChild[]) {
      const post = child.data;
      items.push({
        id: `intel-rd-${post.id}`,
        source: "Reddit",
        title: post.title.replace(/·/g, " "),
        snippet:
          (post.selftext || "").slice(0, 140).trim().replace(/·/g, " ") ||
          `${post.subreddit_name_prefixed} ${post.score} 赞 ${post.num_comments} 评论`,
        url: `https://www.reddit.com${post.permalink}`,
        meta: post.subreddit_name_prefixed,
        selected: true,
      });
    }
  }

  if (ghResult.status === "fulfilled" && ghResult.value?.items) {
    for (const repo of ghResult.value.items as GithubRepo[]) {
      items.push({
        id: `intel-gh-${repo.id}`,
        source: "GitHub",
        title: repo.full_name,
        snippet: (
          repo.description ||
          `GitHub 开源项目 ${repo.language ?? ""}`
        ).replace(/·/g, " "),
        url: repo.html_url,
        meta: `★ ${repo.stargazers_count.toLocaleString()}`,
        selected: true,
      });
    }
  }

  if (items.length === 0) {
    items.push({
      id: `intel-fallback-${Date.now()}`,
      source: "AI 整理",
      title: `「${searchTerm}」核查入口`,
      snippet:
        "当前未从公开 RSS 直接匹配到条目，可点击下方官方信源或复制 Prompt 给 Grok / Gemini 核查原始出处。",
      selected: true,
    });
  }

  return NextResponse.json({
    query: searchTerm,
    count: items.length,
    items: items.slice(0, 20),
  });
}
