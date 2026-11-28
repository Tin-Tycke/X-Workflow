import { NextResponse } from "next/server";
import { needsChineseTranslation, translateSingleToZh } from "@/lib/topicSummary";

interface TranslateTitlesRequest {
  titles: string[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TranslateTitlesRequest;
    const rawTitles = Array.isArray(body.titles) ? body.titles : [];
    const unique = Array.from(
      new Set(rawTitles.map((t) => String(t || "").trim()).filter(Boolean))
    ).slice(0, 8);

    const entries = await Promise.all(
      unique.map(async (title) => {
        if (!needsChineseTranslation(title)) {
          return [title, ""] as const;
        }
        const zh = await translateSingleToZh(title, 2500);
        return [title, zh || ""] as const;
      })
    );

    const translations: Record<string, string> = {};
    for (const [k, v] of entries) {
      if (v) translations[k] = v;
    }

    return NextResponse.json({ ok: true, translations });
  } catch {
    return NextResponse.json(
      { ok: false, translations: {} },
      { status: 400 }
    );
  }
}
