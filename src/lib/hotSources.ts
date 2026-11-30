export interface HotSourceItem {
  source: string;
  rank?: number;
  title: string;
  url?: string;
  url_type?: "search" | "article";
  heat?: string;
  tag?: string;
  published_at?: string;
}

export const HOT_SOURCE_TIMEOUT_MS = 12_000;
export const HOT_SOURCE_CACHE_MS = 30 * 60 * 1000;
export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

const LIMIT = 15;

function omitEmpty(item: HotSourceItem): HotSourceItem {
  const out: HotSourceItem = { source: item.source, title: item.title };
  if (item.rank != null) out.rank = item.rank;
  if (item.url) out.url = item.url;
  if (item.url_type) out.url_type = item.url_type;
  if (item.heat) out.heat = item.heat;
  if (item.tag) out.tag = item.tag;
  if (item.published_at) out.published_at = item.published_at;
  return out;
}

export function trimWeiboHot(payload: unknown, limit = LIMIT): HotSourceItem[] {
  const realtime = (payload as { data?: { realtime?: Array<Record<string, unknown>> } })
    ?.data?.realtime;
  if (!Array.isArray(realtime)) return [];
  return realtime.slice(0, limit).flatMap((row, index) => {
    const title = String(row.word || row.note || "").trim();
    if (!title) return [];
    const rank = Number(row.realpos);
    return [
      omitEmpty({
        source: "微博热搜",
        rank: Number.isFinite(rank) && rank > 0 ? rank : index + 1,
        title,
        url: `https://s.weibo.com/weibo?q=${encodeURIComponent(title)}`,
        url_type: "search",
        heat: row.num != null ? String(row.num) : undefined,
        tag: row.icon_desc ? String(row.icon_desc) : undefined,
      }),
    ];
  });
}

export function trimBaiduHot(payload: unknown, limit = LIMIT): HotSourceItem[] {
  const cards = (payload as { data?: { cards?: Array<{ content?: unknown[] }> } })?.data?.cards;
  const rows: Array<Record<string, unknown>> = [];
  for (const card of cards ?? []) {
    for (const layer of card.content ?? []) {
      const inner = (layer as { content?: unknown[] }).content;
      if (Array.isArray(inner)) {
        for (const row of inner) {
          if (row && typeof row === "object") rows.push(row as Record<string, unknown>);
        }
      }
    }
  }
  return rows.slice(0, limit).flatMap((row, index) => {
    const title = String(row.word || "").trim();
    if (!title) return [];
    const rank = Number(row.index);
    return [
      omitEmpty({
        source: "百度热搜",
        rank: Number.isFinite(rank) && rank > 0 ? rank : index + 1,
        title,
        url: row.url ? String(row.url) : undefined,
        url_type: "search",
        tag:
          [row.newHotName, row.labelTagName, row.hotTag]
            .map((value) => (value == null ? "" : String(value).trim()))
            .find(Boolean) || undefined,
      }),
    ];
  });
}

export function trimFirebaseHnItem(
  item: Record<string, unknown>,
  rank: number
): HotSourceItem | null {
  const title = String(item.title || "").trim();
  if (!title) return null;
  const storyUrl = item.url ? String(item.url) : "";
  const itemUrl = item.id ? `https://news.ycombinator.com/item?id=${item.id}` : "";
  const time = Number(item.time);
  return omitEmpty({
    source: "Hacker News",
    rank,
    title,
    url: storyUrl || itemUrl || undefined,
    url_type: storyUrl ? "article" : "search",
    heat: item.score != null ? String(item.score) : undefined,
    published_at: Number.isFinite(time) && time > 0 ? new Date(time * 1000).toISOString() : undefined,
  });
}

export function trimHackerNews(payload: unknown, limit = LIMIT): HotSourceItem[] {
  const hits = (payload as { hits?: Array<Record<string, unknown>> })?.hits;
  if (!Array.isArray(hits)) return [];
  return hits.slice(0, limit).flatMap((hit, index) => {
    const title = String(hit.title || "").trim();
    if (!title) return [];
    const storyUrl = hit.url ? String(hit.url) : "";
    const itemUrl = hit.objectID
      ? `https://news.ycombinator.com/item?id=${hit.objectID}`
      : "";
    return [
      omitEmpty({
        source: "Hacker News",
        rank: index + 1,
        title,
        url: storyUrl || itemUrl || undefined,
        url_type: storyUrl ? "article" : "search",
        heat: hit.points != null ? String(hit.points) : undefined,
        published_at: hit.created_at ? String(hit.created_at) : undefined,
      }),
    ];
  });
}

export function trimGoogleNewsRss(
  xml: string,
  source: string,
  limit = LIMIT
): HotSourceItem[] {
  const items: HotSourceItem[] = [];
  const rss = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const match of rss) {
    if (items.length >= limit) break;
    const block = match[1];
    const title = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const link = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ?? "";
    const date = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1] ?? "";
    const src = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? "";
    const cleanTitle = title.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, "").trim();
    const cleanLink = link.replace(/<!\[CDATA\[|\]\]>/g, "").trim();
    if (!cleanTitle) continue;
    items.push(
      omitEmpty({
        source,
        rank: items.length + 1,
        title: cleanTitle,
        url: cleanLink || undefined,
        url_type: "article",
        tag: src.replace(/<[^>]+>/g, "").trim() || undefined,
        published_at: date.trim() || undefined,
      })
    );
  }
  return items;
}

export function trimZhihuHot(payload: unknown, limit = LIMIT): HotSourceItem[] {
  const rows = (payload as { data?: Array<Record<string, unknown>> })?.data;
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, limit).flatMap((row, index) => {
    const target = (row.target ?? {}) as Record<string, unknown>;
    const title = String(target.title || row.title || "").trim();
    if (!title) return [];
    const id = target.id ?? row.card_id;
    return [
      omitEmpty({
        source: "知乎热榜",
        rank: index + 1,
        title,
        url: id ? `https://www.zhihu.com/question/${id}` : undefined,
        url_type: "article",
        heat: row.detail_text ? String(row.detail_text) : undefined,
      }),
    ];
  });
}

async function fetchText(url: string, headers: Record<string, string>): Promise<string> {
  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(HOT_SOURCE_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

let memoryCache: { at: number; items: HotSourceItem[] } | null = null;

export async function loadHotSources(now = Date.now()): Promise<{
  items: HotSourceItem[];
  failed: string[];
}> {
  if (memoryCache && now - memoryCache.at < HOT_SOURCE_CACHE_MS) {
    return { items: memoryCache.items, failed: [] };
  }
  const headers = {
    "User-Agent": BROWSER_UA,
    Accept: "application/json, text/plain, */*",
  };
  const jobs: Array<[string, Promise<HotSourceItem[]>]> = [
    [
      "微博热搜",
      fetchText("https://weibo.com/ajax/side/hotSearch", {
        ...headers,
        Referer: "https://weibo.com/",
      }).then((text) => trimWeiboHot(JSON.parse(text))),
    ],
    [
      "百度热搜",
      fetchText("https://top.baidu.com/api/board?platform=wise&tab=realtime", {
        ...headers,
        Referer: "https://top.baidu.com/board?tab=realtime",
      }).then((text) => trimBaiduHot(JSON.parse(text))),
    ],
    ["Hacker News", loadHackerNews(headers)],
    [
      "Google News 英文",
      fetchText("https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en", {
        ...headers,
        Accept: "application/rss+xml, application/xml, text/xml",
      }).then((xml) => trimGoogleNewsRss(xml, "Google News 英文")),
    ],
    [
      "Google News 中文",
      fetchText("https://news.google.com/rss?hl=zh-CN&gl=CN&ceid=CN:zh-Hans", {
        ...headers,
        Accept: "application/rss+xml, application/xml, text/xml",
      }).then((xml) => trimGoogleNewsRss(xml, "Google News 中文")),
    ],
    [
      "知乎热榜",
      fetchText("https://api.zhihu.com/topstory/hot-list?limit=30", {
        ...headers,
        Referer: "https://www.zhihu.com/",
      }).then((text) => trimZhihuHot(JSON.parse(text))),
    ],
  ];
  const settled = await Promise.allSettled(jobs.map(([, job]) => job));
  const items: HotSourceItem[] = [];
  const failed: string[] = [];
  settled.forEach((result, index) => {
    if (result.status === "fulfilled") items.push(...result.value);
    else failed.push(jobs[index][0]);
  });
  const deduped = dedupeHotItems(items);
  if (deduped.length > 0) memoryCache = { at: now, items: deduped };
  return { items: deduped, failed };
}

function dedupeHotItems(items: HotSourceItem[]): HotSourceItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.title.toLowerCase().replace(/\s+/g, " ").slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function loadHackerNews(headers: Record<string, string>): Promise<HotSourceItem[]> {
  try {
    const text = await fetchText(
      "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=20",
      headers
    );
    const items = trimHackerNews(JSON.parse(text));
    if (items.length > 0) return items;
  } catch {
    // Algolia is the default. The official Firebase API is only the fallback.
  }
  const idsText = await fetchText(
    'https://hacker-news.firebaseio.com/v0/topstories.json?orderBy="$key"&limitToFirst=20',
    headers
  );
  const parsed = JSON.parse(idsText) as unknown;
  const ids = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object"
      ? Object.values(parsed as Record<string, unknown>)
      : [];
  const stories = await Promise.all(
    ids.slice(0, 20).map(async (id, index) => {
      const raw = await fetchText(
        `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
        headers
      );
      const story = JSON.parse(raw) as Record<string, unknown>;
      delete story.kids;
      return trimFirebaseHnItem(story, index + 1);
    })
  );
  return stories.filter((item): item is HotSourceItem => Boolean(item));
}
