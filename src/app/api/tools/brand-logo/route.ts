import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawDomain = (searchParams.get("domain") || "").trim().toLowerCase();
  const domain = rawDomain
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/[^a-z0-9.-]/g, "");

  if (!domain || !domain.includes(".")) {
    return NextResponse.json(
      { error: "请提供有效域名（如 openai.com nvidia.com）" },
      { status: 400 }
    );
  }

  const candidates = [
    `https://logo.clearbit.com/${domain}?size=256`,
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      domain
    )}&sz=256`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": "X-Workflow/0.3" },
      });
      if (!res.ok) continue;
      const ct = (res.headers.get("content-type") || "image/png")
        .split(";")[0]
        .trim();
      if (!ct.startsWith("image/")) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength < 200) continue;
      return NextResponse.json({
        ok: true,
        domain,
        dataUrl: `data:${ct};base64,${buf.toString("base64")}`,
      });
    } catch {
      // try next source
    }
  }

  return NextResponse.json(
    { error: `未能获取 ${domain} 的 Logo，可手动上传 PNG` },
    { status: 404 }
  );
}
