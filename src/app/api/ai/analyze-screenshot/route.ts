import { NextResponse } from "next/server";
import { sanitizeVoiceText } from "@/lib/styleRules";
import type { ProviderConfig } from "@/types/workflow";

interface AnalyzeScreenshotRequest {
  provider: Pick<
    ProviderConfig,
    "id" | "protocol" | "apiKey" | "baseUrl" | "model"
  >;
  imageDataUrl: string;
  stepNote?: string;
  topic?: string;
}

interface NormalizedBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label?: string;
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const m = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!m) return null;
  return { mimeType: m[1], base64: m[2] };
}

function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizeBoxes(raw: unknown): NormalizedBox[] {
  if (!Array.isArray(raw)) return [];
  const out: NormalizedBox[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    let ymin: number;
    let xmin: number;
    let ymax: number;
    let xmax: number;

    if (Array.isArray(obj.box_2d) && obj.box_2d.length === 4) {
      [ymin, xmin, ymax, xmax] = obj.box_2d.map(Number);
    } else {
      ymin = Number(obj.ymin);
      xmin = Number(obj.xmin);
      ymax = Number(obj.ymax);
      xmax = Number(obj.xmax);
    }

    if (
      [ymin, xmin, ymax, xmax].some((n) => Number.isNaN(n)) ||
      ymax <= ymin ||
      xmax <= xmin
    ) {
      continue;
    }

    out.push({
      ymin: Math.max(0, Math.min(1000, Math.round(ymin))),
      xmin: Math.max(0, Math.min(1000, Math.round(xmin))),
      ymax: Math.max(0, Math.min(1000, Math.round(ymax))),
      xmax: Math.max(0, Math.min(1000, Math.round(xmax))),
      label: typeof obj.label === "string" ? obj.label : undefined,
    });
  }
  return out;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeScreenshotRequest;
    if (!body?.provider?.apiKey?.trim()) {
      return NextResponse.json(
        { error: "请先在右上角设置中填写 API Key（推荐使用 Google Gemini）" },
        { status: 400 }
      );
    }
    const parsedImg = parseDataUrl(body.imageDataUrl || "");
    if (!parsedImg) {
      return NextResponse.json(
        { error: "截图格式无效，请上传 PNG / JPG / WebP 图片" },
        { status: 400 }
      );
    }

    const prompt = [
      `你是一个精准的教程截图视觉标注助手。请仔细查看这张实操截图，完成三件事：`,
      `1. 找出所有需要【隐私脱敏打码】的区域（redactBoxes）：邮箱地址、手机号、真实姓名、API Key/Token、银行卡号、订单号、IP 地址、账号余额、个人微信号或私密账号 ID。没有就返回空数组 []。`,
      `2. 找出这一步需要【红框标注点击或填写】的核心交互控件（clickBoxes，最多 2 个）：结合用户备注和页面主操作按钮/入口。`,
      `3. 用一句 18 字以内的干练中文概括这一步的操作（stepSummary，禁用间隔号「·」）。`,
      body.topic ? `教程主题：${body.topic}` : "",
      body.stepNote ? `用户本步备注：${body.stepNote}` : "",
      "",
      `所有坐标使用 0 到 1000 的归一化整数坐标 [ymin, xmin, ymax, xmax]（左上角为 0,0，右下角为 1000,1000）。`,
      `严格只返回合法 JSON：`,
      `{`,
      `  "stepSummary": "点击右上角 Upgrade 进入订阅页",`,
      `  "redactBoxes": [{ "box_2d": [120, 450, 155, 680], "label": "邮箱" }],`,
      `  "clickBoxes": [{ "box_2d": [210, 780, 265, 920], "label": "Upgrade 按钮" }]`,
      `}`,
    ]
      .filter(Boolean)
      .join("\n");

    const base = body.provider.baseUrl.replace(/\/$/, "");
    let rawText = "";

    if (body.provider.protocol === "gemini") {
      const endpoint = `${base}/models/${encodeURIComponent(
        body.provider.model
      )}:generateContent?key=${encodeURIComponent(body.provider.apiKey.trim())}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: parsedImg.mimeType,
                    data: parsedImg.base64,
                  },
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.15 },
        }),
      });
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        error?: { message?: string };
      };
      if (!res.ok) {
        return NextResponse.json(
          { error: data.error?.message || `Gemini 视觉分析失败（HTTP ${res.status}）` },
          { status: 502 }
        );
      }
      rawText =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("\n") ?? "";
    } else {
      const endpoint = `${base}/chat/completions`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${body.provider.apiKey.trim()}`,
        },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          model: body.provider.model,
          temperature: 0.15,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: body.imageDataUrl } },
              ],
            },
          ],
        }),
      });
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      };
      if (!res.ok) {
        return NextResponse.json(
          { error: data.error?.message || `视觉模型调用失败（HTTP ${res.status}）` },
          { status: 502 }
        );
      }
      rawText = data.choices?.[0]?.message?.content ?? "";
    }

    const parsed = extractJson(rawText) as {
      stepSummary?: string;
      redactBoxes?: unknown;
      clickBoxes?: unknown;
    } | null;

    if (!parsed) {
      return NextResponse.json(
        { error: "AI 返回坐标格式异常，请重试或手动微调" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      stepSummary: sanitizeVoiceText(String(parsed.stepSummary || "")),
      redactBoxes: normalizeBoxes(parsed.redactBoxes),
      clickBoxes: normalizeBoxes(parsed.clickBoxes).slice(0, 3),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "截图视觉分析失败" },
      { status: 500 }
    );
  }
}
