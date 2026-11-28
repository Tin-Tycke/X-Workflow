import { execFile } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  buildChineseExportDirName,
  formatFigureFileStem,
  parseDataUrlImage,
} from "@/lib/publishing";
import { needsChineseTranslation, translateSingleToZh } from "@/lib/topicSummary";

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
    const rawTitle = (body.title || "未命名文章").trim();
    const chineseTitle = needsChineseTranslation(rawTitle)
      ? (await translateSingleToZh(rawTitle, 2200)) || rawTitle
      : rawTitle;
    const dirName = buildChineseExportDirName(chineseTitle);
    const exportDir = path.join(process.cwd(), "exports", dirName);

    await mkdir(exportDir, { recursive: true });

    const savedFiles: string[] = [];

    await writeFile(
      path.join(exportDir, "正文全文.txt"),
      body.bodyText || "",
      "utf-8"
    );
    savedFiles.push("正文全文.txt");

    if (body.firstReplyLinks?.length > 0) {
      await writeFile(
        path.join(exportDir, "关键参考链接.txt"),
        body.firstReplyLinks.slice(0, 3).join("\n"),
        "utf-8"
      );
      savedFiles.push("关键参考链接.txt");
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
