import { NextResponse } from "next/server";
import {
  AI_GENERATE_TIMEOUT_MS,
  httpStatusForDraftParse,
  parseDraftFromAIResponse,
} from "@/lib/research";
import { DEFAULT_VOICE_RULES, SYSTEM_PROMPT_EN } from "@/lib/styleRules";
import type { ProviderConfig } from "@/types/workflow";

interface GenerateRequestBody {
  provider: Pick<ProviderConfig, "id" | "protocol" | "apiKey" | "baseUrl" | "model">;
  prompt: string;
  voiceRules?: string;
  targetAudience?: "zh-CN" | "zh-TW" | "en";
}

const SYSTEM_BASE = `你正在代笔一位极其厌恶 AI 腔的中文 X 科技博主。
核心红线：
1. 说人话，句子短，干练直接，绝对禁止任何 AI 腔、铺垫表态（如「先说人话」「不得不说」「值得关注的是」）。
2. 全文严禁使用间隔号「·」，分隔一律用空格。
3. 第一人称视角，只写基于真实核实素材的内容，绝不编造体验和数字。
4. 禁止整齐分点（一、二、三或 1. 2. 3. 排比），机制落到具体场景举例。
5. 结尾用冷静判断收束，禁止「我打算……」和「评论区聊聊」「你怎么看」这类互动提问。`;

async function callGemini(
  provider: GenerateRequestBody["provider"],
  prompt: string,
  systemInstruction: string
): Promise<string> {
  const base = provider.baseUrl.replace(/\/$/, "");
  const url = `${base}/models/${encodeURIComponent(
    provider.model
  )}:generateContent?key=${encodeURIComponent(provider.apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.65,
      },
    }),
    signal: AbortSignal.timeout(AI_GENERATE_TIMEOUT_MS),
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
  prompt: string,
  systemInstruction: string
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
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt },
      ],
      temperature: 0.65,
    }),
    signal: AbortSignal.timeout(AI_GENERATE_TIMEOUT_MS),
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

    const systemInstruction =
      body.targetAudience === "en"
        ? `${SYSTEM_PROMPT_EN}\n\n${body.voiceRules?.trim() || ""}`.trim()
        : `${SYSTEM_BASE}\n\n${body.voiceRules?.trim() || DEFAULT_VOICE_RULES}`;

    const rawText =
      body.provider.protocol === "gemini"
        ? await callGemini(body.provider, body.prompt, systemInstruction)
        : await callOpenAICompatible(
            body.provider,
            body.prompt,
            systemInstruction
          );

    const parsed = parseDraftFromAIResponse(rawText);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: parsed.reason, rawText: parsed.raw },
        { status: httpStatusForDraftParse(parsed) }
      );
    }

    return NextResponse.json({ draft: parsed.draft, rawText });
  } catch (err) {
    const message = err instanceof Error ? err.message : "调用 AI 接口失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
