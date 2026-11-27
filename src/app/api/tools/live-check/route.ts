import crypto from "crypto";
import { NextResponse } from "next/server";

interface LiveCheckRequest {
  url: string;
  keyword?: string;
  previousHash?: string;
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

export async function POST(request: Request) {
  let body: LiveCheckRequest;
  try {
    body = (await request.json()) as LiveCheckRequest;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL((body.url || "").trim());
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return NextResponse.json(
        { error: "仅支持 http:// 或 https:// 网址" },
        { status: 400 }
      );
    }
    if (isBlockedHost(parsedUrl.hostname)) {
      return NextResponse.json(
        { error: "禁止巡检本地内网地址" },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "网址格式无效" }, { status: 400 });
  }

  try {
    const res = await fetch(parsedUrl.toString(), {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "X-Workflow-LiveCheck/0.2",
        Accept: "text/html,application/xhtml+xml,text/plain,*/*",
      },
    });

    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch
      ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 120)
      : parsedUrl.hostname;

    const cleanText = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Hash the first 30KB of normalized visible text to detect meaningful content updates
    const hash = crypto
      .createHash("sha256")
      .update(cleanText.slice(0, 30000))
      .digest("hex")
      .slice(0, 16);

    const keyword = (body.keyword || "").trim();
    let keywordFound = false;
    let snippet = cleanText.slice(0, 160);

    if (keyword) {
      const idx = cleanText.toLowerCase().indexOf(keyword.toLowerCase());
      if (idx >= 0) {
        keywordFound = true;
        const start = Math.max(0, idx - 40);
        const end = Math.min(cleanText.length, idx + keyword.length + 100);
        snippet = cleanText.slice(start, end);
      }
    }

    const changed = Boolean(body.previousHash && body.previousHash !== hash);

    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      title,
      hash,
      changed,
      keywordFound,
      snippet,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "页面抓取失败",
        checkedAt: new Date().toISOString(),
      },
      { status: 502 }
    );
  }
}
