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
    const title = input.title || "未命名";
    let size = title.length > 42 ? 40 : title.length > 24 ? 52 : 64;
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${size}px sans-serif`;
    const lines: string[] = [];
    let line = "";
    for (const char of title) {
      const next = line + char;
      if (ctx.measureText(next).width > 1280 && line) {
        lines.push(line);
        line = char;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    while (lines.length > 4 && size > 32) {
      size -= 4;
      ctx.font = `700 ${size}px sans-serif`;
    }
    lines.slice(0, 4).forEach((row, index) => {
      ctx.fillText(row, 96, 220 + index * (size + 8));
    });
    ctx.fillStyle = "#e4e4e7";
    ctx.font = "400 28px sans-serif";
    ctx.fillText(input.subtitle || "", 96, 540);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}
