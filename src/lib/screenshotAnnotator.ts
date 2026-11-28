import type { ScreenshotBox } from "@/types/workflow";

export interface NormalizedBoxInput {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label?: string;
}

/**
 * Converts 0..1000 normalized AI bounding boxes into natural pixel ScreenshotBoxes.
 */
export function normalizedBoxesToPixels(
  redactBoxes: NormalizedBoxInput[],
  clickBoxes: NormalizedBoxInput[],
  imgWidth: number,
  imgHeight: number
): ScreenshotBox[] {
  const out: ScreenshotBox[] = [];
  const toPx = (
    b: NormalizedBoxInput,
    tool: "redact" | "redbox",
    idx: number
  ): ScreenshotBox | null => {
    const x = Math.round((b.xmin / 1000) * imgWidth);
    const y = Math.round((b.ymin / 1000) * imgHeight);
    const w = Math.round(((b.xmax - b.xmin) / 1000) * imgWidth);
    const h = Math.round(((b.ymax - b.ymin) / 1000) * imgHeight);
    if (w < 6 || h < 6) return null;
    return {
      id: `ai-${tool}-${idx}-${Date.now()}`,
      tool,
      x,
      y,
      w,
      h,
    };
  };

  redactBoxes.forEach((b, i) => {
    const px = toPx(b, "redact", i);
    if (px) out.push(px);
  });
  clickBoxes.forEach((b, i) => {
    const px = toPx(b, "redbox", i);
    if (px) out.push(px);
  });
  return out;
}

export function drawBoxesOnCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxes: ScreenshotBox[]
) {
  const w = img.naturalWidth || 960;
  const h = img.naturalHeight || 540;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  let redIndex = 0;
  for (const box of boxes) {
    const rx = box.w < 0 ? box.x + box.w : box.x;
    const ry = box.h < 0 ? box.y + box.h : box.y;
    const rw = Math.abs(box.w);
    const rh = Math.abs(box.h);
    if (rw < 4 || rh < 4) continue;

    if (box.tool === "redact") {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = "#27272a";
      const cell = Math.max(8, Math.round(Math.min(rw, rh) / 4));
      for (let x = rx; x < rx + rw; x += cell * 2) {
        for (let y = ry; y < ry + rh; y += cell * 2) {
          ctx.fillRect(
            x,
            y,
            Math.min(cell, rx + rw - x),
            Math.min(cell, ry + rh - y)
          );
        }
      }
    } else {
      redIndex += 1;
      const lineWidth = Math.max(4, Math.round(w / 220));
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(rx, ry, rw, rh);

      const radius = Math.max(14, Math.round(w / 55));
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(rx, ry, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.round(radius * 1.1)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(redIndex), rx, ry + 1);
    }
  }
}

export function renderAnnotatedScreenshot(
  rawDataUrl: string,
  boxes: ScreenshotBox[]
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 960;
      const height = img.naturalHeight || 540;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("无法创建画布上下文"));
        return;
      }
      drawBoxesOnCanvas(ctx, img, boxes);
      resolve({
        dataUrl: canvas.toDataURL("image/png"),
        width,
        height,
      });
    };
    img.onerror = (err) => reject(err);
    img.src = rawDataUrl;
  });
}

export function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 960,
        height: img.naturalHeight || 540,
      });
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}
