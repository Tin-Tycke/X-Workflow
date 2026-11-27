import { NextResponse } from "next/server";
import { parseDraftFromAIResponse } from "@/lib/research";
import type { ProviderConfig } from "@/types/workflow";

interface GenerateRequestBody {
  provider: Pick<ProviderConfig, "id" | "protocol" | "apiKey" | "baseUrl" | "model">;
  prompt: string;
}

async function callGemini(
  provider: GenerateRequestBody["provider"],
  prompt: string
): Promise<string> {
  const base = provider.baseUrl.replace(/\/$/, "");
  const url = `${base}/models/${encodeURIComponent(
    provider.model
  )}:generateContent?key=${encodeURIComponent(provider.apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
      },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API 错误 (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  return (
    data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? ""
  );
}

async function callOpenAICompatible(
  provider: GenerateRequestBody["provider"],
  prompt: string
): Promise<string> {
  const base = provider.baseUrl.replace(/\/$/, "");
  const url = `${base}/chat/completions`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify({
      model: provider.model,
      messages: [
        {
          role: "system",
          content: "你是专业中文 X 长文与深度内容创作者，擅长结构清晰、观点鲜明、可读性极高的文章写作。",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API 错误 (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content ?? "";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as GenerateRequestBody;
    if (!body?.provider?.apiKey?.trim()) {
      return NextResponse.json(
        { error: "请先在右上角设置中填写 API Key，或切换到网页版 AI 协同模式。" },
        { status: 400 }
      );
    }

    const rawText =
      body.provider.protocol === "gemini"
        ? await callGemini(body.provider, body.prompt)
        : await callOpenAICompatible(body.provider, body.prompt);

    const draft = parseDraftFromAIResponse(rawText);
    if (!draft) {
      return NextResponse.json(
        { error: "AI 返回内容为空，请重试。", rawText },
        { status: 502 }
      );
    }

    return NextResponse.json({ draft, rawText });
  } catch (err) {
    const message = err instanceof Error ? err.message : "调用 AI 接口失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
