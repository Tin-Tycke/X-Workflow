export interface StitchStepInput {
  dataUrl: string;
  label: string;
  stepNumber: number;
}

export interface StitchSlotLayout {
  index: number;
  stepNumber: number;
  label: string;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  imgX: number;
  imgY: number;
  imgW: number;
  imgH: number;
  arrowAfterX?: number;
  arrowAfterY?: number;
}

export interface StitchCanvasPlan {
  width: number;
  height: number;
  slots: StitchSlotLayout[];
}

/**
 * Computes a clean horizontal multi-step flow layout (5:2-like wide aspect ratio,
 * e.g. 2000x800 for 2-4 steps) with step header badges and connecting arrows.
 */
export function computeHorizontalStitchPlan(
  steps: Array<{ label: string; stepNumber: number }>
): StitchCanvasPlan {
  const count = Math.max(1, Math.min(4, steps.length));
  const width = count <= 2 ? 1800 : count === 3 ? 2100 : 2400;
  const height = count <= 2 ? 760 : count === 3 ? 820 : 860;

  const padX = 48;
  const padTop = 44;
  const padBottom = 44;
  const arrowGap = 56;
  const headerH = 54;
  const innerPad = 14;

  const totalArrowsW = (count - 1) * arrowGap;
  const cardW = Math.floor((width - padX * 2 - totalArrowsW) / count);
  const cardH = height - padTop - padBottom;

  const slots: StitchSlotLayout[] = steps.slice(0, count).map((s, idx) => {
    const cardX = padX + idx * (cardW + arrowGap);
    const cardY = padTop;
    const imgX = cardX + innerPad;
    const imgY = cardY + headerH;
    const imgW = cardW - innerPad * 2;
    const imgH = cardH - headerH - innerPad;

    return {
      index: idx,
      stepNumber: s.stepNumber,
      label: s.label.trim() || `步骤 ${s.stepNumber}`,
      cardX,
      cardY,
      cardW,
      cardH,
      imgX,
      imgY,
      imgW,
      imgH,
      arrowAfterX: idx < count - 1 ? cardX + cardW + arrowGap / 2 : undefined,
      arrowAfterY: idx < count - 1 ? cardY + cardH / 2 + 12 : undefined,
    };
  });

  return { width, height, slots };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Stitches 2–4 tutorial step screenshots side-by-side into a single wide
 * horizontal flow image (approx 5:2) with STEP badges, short captions,
 * and clear right-pointing process arrows between steps.
 */
export async function renderHorizontalStepStrip(
  steps: StitchStepInput[]
): Promise<string> {
  if (steps.length === 0) {
    throw new Error("至少需要 1 张截图才能拼图");
  }

  const plan = computeHorizontalStitchPlan(
    steps.map((s) => ({ label: s.label, stepNumber: s.stepNumber }))
  );
  const images = await Promise.all(steps.slice(0, 4).map((s) => loadImage(s.dataUrl)));

  const canvas = document.createElement("canvas");
  canvas.width = plan.width;
  canvas.height = plan.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("无法创建画布上下文");

  // Clean light editorial background
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, plan.width, plan.height);

  // Subtle top border accent
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, plan.width, 2);

  for (let i = 0; i < plan.slots.length; i++) {
    const slot = plan.slots[i];
    const img = images[i];

    // White elevated step card
    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(15, 23, 42, 0.08)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.beginPath();
    ctx.roundRect(slot.cardX, slot.cardY, slot.cardW, slot.cardH, 20);
    ctx.fill();
    ctx.restore();

    // Card subtle border
    ctx.save();
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(slot.cardX, slot.cardY, slot.cardW, slot.cardH, 20);
    ctx.stroke();
    ctx.restore();

    // Step pill badge (STEP 01)
    const badgeText = `STEP ${String(slot.stepNumber).padStart(2, "0")}`;
    ctx.save();
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.roundRect(slot.cardX + 16, slot.cardY + 13, 92, 28, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, slot.cardX + 62, slot.cardY + 27);

    // Step short title
    ctx.fillStyle = "#18181b";
    ctx.font = '600 19px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const maxLabelW = slot.cardW - 134;
    let label = slot.label;
    while (label.length > 2 && ctx.measureText(label).width > maxLabelW) {
      label = `${label.slice(0, -2)}…`;
    }
    ctx.fillText(label, slot.cardX + 120, slot.cardY + 27);
    ctx.restore();

    // Image viewport (aspect-fit inside rounded inner frame so nothing is cropped out)
    ctx.save();
    ctx.fillStyle = "#f4f4f5";
    ctx.beginPath();
    ctx.roundRect(slot.imgX, slot.imgY, slot.imgW, slot.imgH, 12);
    ctx.fill();
    ctx.clip();

    const imgRatio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const boxRatio = slot.imgW / slot.imgH;
    let drawW = slot.imgW;
    let drawH = slot.imgH;
    let drawX = slot.imgX;
    let drawY = slot.imgY;

    if (imgRatio > boxRatio) {
      drawH = slot.imgW / imgRatio;
      drawY = slot.imgY + (slot.imgH - drawH) / 2;
    } else {
      drawW = slot.imgH * imgRatio;
      drawX = slot.imgX + (slot.imgW - drawW) / 2;
    }
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();

    // Process direction arrow between cards
    if (slot.arrowAfterX !== undefined && slot.arrowAfterY !== undefined) {
      const cx = slot.arrowAfterX;
      const cy = slot.arrowAfterY;
      ctx.save();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy);
      ctx.lineTo(cx + 6, cy);
      ctx.moveTo(cx + 1, cy - 6);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx + 1, cy + 6);
      ctx.stroke();
      ctx.restore();
    }
  }

  return canvas.toDataURL("image/png");
}
