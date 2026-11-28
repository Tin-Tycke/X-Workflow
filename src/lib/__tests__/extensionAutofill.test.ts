import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const extDir = path.resolve(process.cwd(), "chrome-extension");
const autofillSource = fs.readFileSync(
  path.join(extDir, "autofill-x.js"),
  "utf8"
);
const manifest = JSON.parse(
  fs.readFileSync(path.join(extDir, "manifest.json"), "utf8")
);

describe("chrome-extension autofill-x.js safety & reliability invariants", () => {
  it("grants unlimitedStorage in manifest for multi-image payloads", () => {
    expect(manifest.permissions).toContain("storage");
    expect(manifest.permissions).toContain("unlimitedStorage");
  });

  it("waits in a bounded loop for the X body editor to mount before consuming autoFilled", () => {
    expect(autofillSource).toContain("const ready = Boolean(findBodyEditor());");
    expect(autofillSource).toContain("clearInterval(waitTimer);");
    expect(autofillSource).toContain("autoFilled: true");
    expect(autofillSource).toContain("hasAutoFilledThisSession");
  });

  it("keeps body image copy strictly clipboard-only and never touches file inputs or X toolbar", () => {
    const fnStart = autofillSource.indexOf("async function copyImageToClipboardOnly");
    const fnEnd = autofillSource.indexOf("function renderFloatingBar");
    expect(fnStart).toBeGreaterThan(-1);
    expect(fnEnd).toBeGreaterThan(fnStart);

    const copyFnBody = autofillSource.slice(fnStart, fnEnd);
    expect(copyFnBody).toContain("navigator.clipboard.write");
    expect(copyFnBody).not.toContain('input[type="file"]');
    expect(copyFnBody).not.toContain("uploadTopCoverImage");
    expect(copyFnBody).not.toContain("querySelector");
  });
});
