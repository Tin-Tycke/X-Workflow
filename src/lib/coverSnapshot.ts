export function renderCoverDataUrl(input: {
  title: string;
  subtitle?: string;
  badge?: string;
}): string | null {
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1500;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const gradient = ctx.createLinearGradient(0, 0, 1500, 600);
    gradient.addColorStop(0, "#18181b");
    gradient.addColorStop(1, "#312e81");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1500, 600);
    ctx.fillStyle = "#c7d2fe";
    ctx.font = "600 22px sans-serif";
    ctx.fillText((input.badge || "X-WORKFLOW").slice(0, 24), 96, 140);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 64px sans-serif";
    ctx.fillText((input.title || "未命名").slice(0, 18), 96, 280);
    ctx.fillStyle = "#e4e4e7";
    ctx.font = "400 28px sans-serif";
    ctx.fillText((input.subtitle || "").slice(0, 36), 96, 360);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}
