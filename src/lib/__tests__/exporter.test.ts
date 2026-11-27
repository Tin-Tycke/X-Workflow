import { describe, expect, it } from "vitest";
import { exportToDocxBlob, exportToMarkdown } from "@/lib/exporter";
import { createSampleProject } from "@/lib/templates";

describe("article exporter", () => {
  it("exports markdown with title, author, intro, sections, and CTA", () => {
    const project = createSampleProject();
    const md = exportToMarkdown(project, "@Tynric_carter");

    expect(md).toContain(`# ${project.activeTitle}`);
    expect(md).toContain("> 作者：@Tynric_carter");
    expect(md).toContain(`## ${project.sections[0].heading}`);
    expect(md).toContain(project.cta);
  });

  it("generates a non-empty .docx Blob", async () => {
    const project = createSampleProject();
    const blob = await exportToDocxBlob(project, "@Tynric_carter");

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBeGreaterThan(1000);
  });
});
