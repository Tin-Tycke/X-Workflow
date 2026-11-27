import { NextResponse } from "next/server";
import type { ProviderConfig } from "@/types/workflow";

interface CoverImageRequest {
  title: string;
  subtitle?: string;
  styleHint?: string;
  provider: Pick<
    ProviderConfig,
    "id" | "protocol" | "apiKey" | "baseUrl" | "model"
  >;
}

function buildCoverArtPrompt(
  title: string,
  subtitle?: string,
  styleHint?: string
): string {
  return [
    `Create a striking, high-craft editorial widescreen banner illustration (ultra-wide 5:2 composition) for a tech/business article titled "${title}".`,
    subtitle ? `Context: ${subtitle}.` : "",
    styleHint ? `Visual direction: ${styleHint}.` : "",
    "Requirements: clean modern magazine photography or 3D editorial art, rich lighting and depth, subtle negative space for headline legibility, NO embedded text, NO watermarks, NO letters or numbers.",
  ]
    .filter(Boolean)
    .join(" ");
}

async function generateWithGoogle(
  provider: CoverImageRequest["provider"],
  prompt: string
): Promise<string> {
  const base = provider.baseUrl.replace(/\/$/, "");

  // 1. Try Imagen 3 endpoint first
  const imagenUrl = `${base}/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
    provider.apiKey
  )}`;
  const imagenRes = await fetch(imagenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: "16:9",
      },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (imagenRes.ok) {
    const data = (await imagenRes.json()) as {
      predictions?: Array<{
        bytesBase64Encoded?: string;
        mimeType?: string;
      }>;
    };
    const pred = data.predictions?.[0];
    if (pred?.bytesBase64Encoded) {
      return `data:${pred.mimeType || "image/png"};base64,${
        pred.bytesBase64Encoded
      }`;
    }
  }

  // 2. Fallback to Gemini native image generation model
  const geminiImgUrl = `${base}/models/gemini-2.0-flash-preview-image-generation:generateContent?key=${encodeURIComponent(
    provider.apiKey
  )}`;
  const gemRes = await fetch(geminiImgUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!gemRes.ok) {
    const errText = await gemRes.text();
    throw new Error(
      `Google 生图接口失败 (${gemRes.status}): ${errText.slice(0, 180)}`
    );
  }

  const gemData = (await gemRes.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };
  const part = gemData.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData?.data
  );
  if (!part?.inlineData?.data) {
    throw new Error("Google 未返回图片数据，请检查模型权限");
  }
  return `data:${part.inlineData.mimeType || "image/png"};base64,${
    part.inlineData.data
  }`;
}

async function generateWithOpenAICompatible(
  provider: CoverImageRequest["provider"],
  prompt: string
): Promise<string> {
  const base = provider.baseUrl.replace(/\/$/, "");
  const model =
    provider.id === "grok" ? "grok-2-image" : "dall-e-3";

  const body: Record<string, unknown> = {
    model,
    prompt,
    n: 1,
    response_format: "b64_json",
  };
  if (provider.id === "chatgpt") {
    body.size = "1792x1024";
  }

  const res = await fetch(`${base}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`生图接口错误 (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const first = data.data?.[0];
  if (first?.b64_json) {
    return `data:image/png;base64,${first.b64_json}`;
  }
  if (first?.url) {
    const imgRes = await fetch(first.url, {
      signal: AbortSignal.timeout(15000),
    });
    if (imgRes.ok) {
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const ct = imgRes.headers.get("content-type") || "image/png";
      return `data:${ct};base64,${buf.toString("base64")}`;
    }
  }
  throw new Error("未收到生成图片数据");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CoverImageRequest;
    const prompt = buildCoverArtPrompt(
      body.title || "AI 科技趋势深度解读",
      body.subtitle,
      body.styleHint
    );

    if (!body?.provider?.apiKey?.trim()) {
      return NextResponse.json(
        {
          mode: "prompt-only",
          prompt,
          error:
            "未配置 API Key，已为你生成生图 Prompt，可复制到网页版 Gemini / ChatGPT / Grok 生图后上传底图。",
        },
        { status: 400 }
      );
    }

    const imageDataUrl =
      body.provider.protocol === "gemini"
        ? await generateWithGoogle(body.provider, prompt)
        : await generateWithOpenAICompatible(body.provider, prompt);

    return NextResponse.json({
      ok: true,
      imageDataUrl,
      prompt,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI 生图失败" },
      { status: 500 }
    );
  }
}
