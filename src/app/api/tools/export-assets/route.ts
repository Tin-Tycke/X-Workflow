import { execFile } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { formatFigureFileStem, parseDataUrlImage } from "@/lib/publishing";

interface ExportAssetsBody {
  title: string;
  bodyText: string;
  firstReplyLinks: string[];
  coverDataUrl?: string;
  sectionImages: Array<{ index: number; heading: string; dataUrl: string }>;
  openInFinder?: boolean;
}

function decodeBase64Image(
  dataUrl: string
): { buffer: Buffer; ext: "png" | "jpg" | "webp" } | null {
  const parsed = parseDataUrlImage(dataUrl);
  if (!parsed) return null;
  return {
    buffer: Buffer.from(parsed.base64, "base64"),
    ext: parsed.ext,
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExportAssetsBody;
    const slugBase = (body.title || "x-article")
      .replace(/[\\/:*?"<>|\s]+/g, "-")
      .slice(0, 32);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const dirName = `${stamp}-${slugBase || "article"}`;
    const exportDir = path.join(process.cwd(), "exports", dirName);

    await mkdir(exportDir, { recursive: true });

    const savedFiles: string[] = [];

    await writeFile(
      path.join(exportDir, "00-article-body.txt"),
      body.bodyText || "",
      "utf-8"
    );
    savedFiles.push("00-article-body.txt");

    if (body.firstReplyLinks?.length > 0) {
      await writeFile(
        path.join(exportDir, "00-first-reply-links.txt"),
        body.firstReplyLinks.join("\n"),
        "utf-8"
      );
      savedFiles.push("00-first-reply-links.txt");
    }

    if (body.coverDataUrl) {
      const decoded = decodeBase64Image(body.coverDataUrl);
      if (decoded) {
        const coverName = `00-封面-5比2.${decoded.ext}`;
        await writeFile(path.join(exportDir, coverName), decoded.buffer);
        savedFiles.push(coverName);
      }
    }

    let figCounter = 0;
    for (const img of body.sectionImages ?? []) {
      const decoded = decodeBase64Image(img.dataUrl);
      if (!decoded) continue;
      figCounter += 1;
      const filename = `${formatFigureFileStem(figCounter)}.${decoded.ext}`;
      await writeFile(path.join(exportDir, filename), decoded.buffer);
      savedFiles.push(filename);
    }

    // Automatically open the exported folder in Finder on macOS so user can drag images straight into X
    if (body.openInFinder !== false && process.platform === "darwin") {
      execFile("open", [exportDir], () => {
        // non-blocking
      });
    }

    return NextResponse.json({
      ok: true,
      exportDir,
      savedFiles,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "导出本地发布包失败" },
      { status: 500 }
    );
  }
}
