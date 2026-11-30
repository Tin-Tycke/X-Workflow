import { NextResponse } from "next/server";
import { loadHotSources } from "@/lib/hotSources";

export async function GET() {
  const { items, failed } = await loadHotSources();
  return NextResponse.json({
    items: items.slice(0, 80),
    failed,
  });
}
