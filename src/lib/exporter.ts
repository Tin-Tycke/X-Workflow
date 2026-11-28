import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { formatFigureMarker } from "@/lib/publishing";
import type { ArticleProject } from "@/types/workflow";

export function exportToMarkdown(
  project: ArticleProject,
  authorHandle?: string
): string {
  const lines: string[] = [];
  const title = project.activeTitle.trim() || "未命名 X 长文";
  lines.push(`# ${title}`);
  if (authorHandle?.trim()) {
    lines.push(`> 作者：${authorHandle.trim()}`);
  }
  lines.push("");

  if (project.intro.trim()) {
    lines.push(project.intro.trim());
    lines.push("");
  }

  let figCounter = 0;
  for (const section of project.sections) {
    if (section.heading.trim()) {
      lines.push(`## ${section.heading.trim()}`);
      lines.push("");
    }
    if (section.content.trim()) {
      lines.push(section.content.trim());
      lines.push("");
    }
    if (section.imageDataUrl) {
      figCounter += 1;
      lines.push(formatFigureMarker(figCounter));
      lines.push("");
    }
    if (section.imageCaption?.trim()) {
      lines.push(`*[配图：${section.imageCaption.trim()}]*`);
      lines.push("");
    }
  }

  if (project.cta.trim()) {
    lines.push("---");
    lines.push("");
    lines.push(project.cta.trim());
  }

  return lines.join("\n").trim() + "\n";
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!match) return null;
  const base64 = match[2];
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function buildDocxDocument(
  project: ArticleProject,
  authorHandle?: string
): Document {
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      text: project.activeTitle.trim() || "未命名 X 长文",
      heading: HeadingLevel.TITLE,
      spacing: { after: 200 },
    })
  );

  if (authorHandle?.trim()) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `作者：${authorHandle.trim()}`,
            color: "666666",
            size: 20,
          }),
        ],
        spacing: { after: 240 },
      })
    );
  }

  if (project.cover.dataUrl) {
    const coverBytes = dataUrlToUint8Array(project.cover.dataUrl);
    if (coverBytes) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              type: "png",
              data: coverBytes,
              transformation: {
                width: 600,
                height: 240,
              },
            }),
          ],
          spacing: { after: 280 },
        })
      );
    }
  }

  if (project.intro.trim()) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: project.intro.trim(), size: 22 })],
        spacing: { after: 240 },
      })
    );
  }

  for (const section of project.sections) {
    if (section.heading.trim()) {
      children.push(
        new Paragraph({
          text: section.heading.trim(),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
        })
      );
    }

    if (section.content.trim()) {
      for (const para of section.content.split(/\n+/)) {
        if (!para.trim()) continue;
        children.push(
          new Paragraph({
            children: [new TextRun({ text: para.trim(), size: 22 })],
            spacing: { after: 160 },
          })
        );
      }
    }

    if (section.imageDataUrl) {
      const imgBytes = dataUrlToUint8Array(section.imageDataUrl);
      if (imgBytes) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                type: "png",
                data: imgBytes,
                transformation: {
                  width: 560,
                  height: 315,
                },
              }),
            ],
            spacing: { after: 100 },
          })
        );
      }
    }

    if (section.imageCaption?.trim()) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: section.imageCaption.trim(),
              italics: true,
              color: "666666",
              size: 18,
            }),
          ],
          spacing: { after: 200 },
        })
      );
    }
  }

  if (project.cta.trim()) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: project.cta.trim(),
            bold: true,
            size: 22,
          }),
        ],
        spacing: { before: 240, after: 120 },
      })
    );
  }

  return new Document({
    sections: [{ children }],
  });
}

export async function exportToDocxBlob(
  project: ArticleProject,
  authorHandle?: string
): Promise<Blob> {
  const doc = buildDocxDocument(project, authorHandle);
  return Packer.toBlob(doc);
}
