import { NextResponse } from "next/server";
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

  const searchTerm = (body.query || body.topic || "AI Agent").trim();
  const items: IntelItem[] = [];

  const [hnResult, ghResult, redditResult] = await Promise.allSettled([
    fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
        searchTerm
      )}&tags=story&hitsPerPage=5`,
      { signal: AbortSignal.timeout(5000) }
    ).then((r) => (r.ok ? r.json() : null)),

    fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(
        searchTerm
      )}&sort=stars&order=desc&per_page=4`,
      {
        signal: AbortSignal.timeout(5000),
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "X-Workflow-Local-App",
        },
      }
    ).then((r) => (r.ok ? r.json() : null)),

    fetch(
      `https://www.reddit.com/search.json?q=${encodeURIComponent(
        searchTerm
      )}&sort=relevance&limit=4`,
      {
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": "X-Workflow-Local-App/0.1" },
      }
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (hnResult.status === "fulfilled" && hnResult.value?.hits) {
    for (const hit of hnResult.value.hits as HnHit[]) {
      if (!hit.title) continue;
      items.push({
        id: `intel-hn-${hit.objectID}`,
        source: "Hacker News",
        title: hit.title,
        snippet: `社区热度 ${hit.points ?? 0} 分，${hit.num_comments ?? 0} 条讨论，作者 ${hit.author ?? "unknown"}。`,
        url:
          hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
        meta: `${hit.points ?? 0} pts`,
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
        snippet:
          repo.description ||
          `GitHub 高星相关项目（${repo.language ?? "开源"}）。`,
        url: repo.html_url,
        meta: `★ ${repo.stargazers_count.toLocaleString()}`,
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
        title: post.title,
        snippet:
          (post.selftext || "").slice(0, 140).trim() ||
          `${post.subreddit_name_prefixed} 热议帖（${post.score} 赞，${post.num_comments} 评论）。`,
        url: `https://www.reddit.com${post.permalink}`,
        meta: post.subreddit_name_prefixed,
        selected: true,
      });
    }
  }

  if (items.length === 0) {
    items.push({
      id: `intel-fallback-${Date.now()}`,
      source: "AI 整理",
      title: `「${searchTerm}」核心背景与讨论要点`,
      snippet:
        "当前未能直连外部公开源，你可以点击下方「复制搜集 Prompt」去 Grok / Gemini / ChatGPT / Muse 网页版大范围搜集后粘贴到这里。",
      selected: true,
    });
  }

  return NextResponse.json({
    query: searchTerm,
    count: items.length,
    items,
  });
}
