import { NextResponse } from "next/server";
import type { IntelItem } from "@/types/workflow";

interface GrokSearchRequest {
  query: string;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

function buildGrokXSearchPrompt(query: string): string {
  return [
    `在 X (Twitter) 上实时检索关于「${query}」的一手爆料、官方账号动态与高互动争议帖。`,
    "",
    "要求：",
    "1. 只返回真实存在的 X 帖子、官方账号公告或有实测截图/数据的讨论，绝不编造",
    "2. 列出 5 条高价值信息，每条给出：发帖账号 @handle、核心事实/争议点、以及帖子链接（如可获取）",
    "3. 标出哪条最值得深挖或最容易引发讨论",
  ].join("\n");
}

export async function POST(request: Request) {
  let body: GrokSearchRequest = { query: "" };
  try {
    body = (await request.json()) as GrokSearchRequest;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const query = (body.query || "").trim();
  if (!query) {
    return NextResponse.json({ error: "请提供检索关键词" }, { status: 400 });
  }

  const prompt = buildGrokXSearchPrompt(query);
  const apiKey = body.apiKey?.trim();

  if (!apiKey) {
    return NextResponse.json({
      mode: "web-prompt",
      prompt,
      grokWebUrl: "https://grok.com",
      items: [] as IntelItem[],
    });
  }

  try {
    const base = (body.baseUrl || "https://api.x.ai/v1").replace(/\/$/, "");
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: body.model || "grok-3",
        messages: [
          {
            role: "system",
            content:
              "你是 X 平台实时情报员。只输出真实检索到的 X 帖子与官方动态，返回 JSON 数组：[{\"title\":\"@handle 核心事实\",\"snippet\":\"具体细节与争议点\",\"url\":\"https://x.com/...\"}]",
          },
          { role: "user", content: prompt },
        ],
        search_parameters: {
          mode: "on",
          sources: [{ type: "x" }],
        },
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(40000),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        {
          error: `Grok X 检索接口错误 (${res.status}): ${errText.slice(0, 180)}`,
          prompt,
          grokWebUrl: "https://grok.com",
        },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content ?? "";
    const jsonStr =
      raw.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ??
      raw.match(/\[[\s\S]*\]/)?.[0];

    const items: IntelItem[] = [];
    if (jsonStr) {
      try {
        const parsed = JSON.parse(jsonStr) as Array<{
          title?: string;
          snippet?: string;
          url?: string;
        }>;
        for (let i = 0; i < parsed.length; i++) {
          const row = parsed[i];
          if (!row.title && !row.snippet) continue;
          items.push({
            id: `grok-x-${Date.now()}-${i}`,
            source: "AI 整理",
            title: String(row.title || "X 实时动态").replace(/·/g, " "),
            snippet: String(row.snippet || "").replace(/·/g, " "),
            url: row.url ? String(row.url) : undefined,
            meta: "Grok X 扒料",
            selected: true,
          });
        }
      } catch {
        // fallback below
      }
    }

    if (items.length === 0 && raw.trim()) {
      items.push({
        id: `grok-x-raw-${Date.now()}`,
        source: "AI 整理",
        title: `Grok X 实时扒料：${query}`,
        snippet: raw.replace(/·/g, " ").slice(0, 400),
        meta: "Grok X 扒料",
        selected: true,
      });
    }

    return NextResponse.json({ mode: "api", items, raw });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Grok X 检索失败",
        prompt,
        grokWebUrl: "https://grok.com",
      },
      { status: 500 }
    );
  }
}
