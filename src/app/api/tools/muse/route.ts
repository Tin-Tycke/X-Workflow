import { NextResponse } from "next/server";

interface MuseRequestBody {
  prompt: string;
  kind?: "image" | "video";
  token?: string;
  baseUrl?: string;
}

export async function POST(request: Request) {
  let body: MuseRequestBody;
  try {
    body = (await request.json()) as MuseRequestBody;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const prompt = (body.prompt || "").trim();
  if (!prompt) {
    return NextResponse.json({ error: "请输入生成提示词" }, { status: 400 });
  }

  const token = (body.token || process.env.USEAPI_TOKEN || "").trim();
  if (!token) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "尚未配置 USEAPI_TOKEN。请先在右上角「设置 → Muse」填入 useapi.net 的 Token（或写入本机 .env.local 的 USEAPI_TOKEN），提醒：useapi.net 需 15 美元/月，建议只绑定 Muse 小号。",
      },
      { status: 400 }
    );
  }

  const kind = body.kind === "video" ? "video" : "image";
  const base = (
    body.baseUrl || "https://api.useapi.net/v1/muse"
  ).replace(/\/$/, "");
  const endpoint = kind === "video" ? `${base}/videos` : `${base}/images`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ prompt }),
      signal: AbortSignal.timeout(30000),
    });

    const text = await res.text();
    let payload: unknown = text;
    try {
      payload = JSON.parse(text);
    } catch {
      // keep raw text
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          configured: true,
          error: `useapi.net 返回错误 (${res.status})`,
          details: payload,
        },
        { status: res.status }
      );
    }

    return NextResponse.json({
      configured: true,
      kind,
      endpoint,
      result: payload,
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "调用 useapi.net 失败",
      },
      { status: 502 }
    );
  }
}
