export interface SnapResult {
  x: number;
  y: number;
  guideX: number | null;
  guideY: number | null;
}

const CANVAS_W = 1500;
const CANVAS_H = 600;
const CENTER_X = CANVAS_W / 2; // 750
const CENTER_Y = CANVAS_H / 2; // 300
const SAFE_LEFT_X = 120;
const SAFE_RIGHT_X = CANVAS_W - 120; // 1380

/**
 * Snaps a dragged cover element to canvas centerlines or safe margins.
 * - For "logo", x/y represent the top-left corner of a square of size `boxSize`.
 * - For "center" text, x is the horizontal center anchor.
 * - For "left" text, x is the left anchor.
 */
export function computeCanvasSnap(params: {
  x: number;
  y: number;
  anchor: "logo" | "center" | "left";
  boxSize?: number;
  threshold?: number;
}): SnapResult {
  const { anchor, boxSize = 0, threshold = 14 } = params;
  let { x, y } = params;
  let guideX: number | null = null;
  let guideY: number | null = null;

  if (anchor === "logo") {
    const centerX = x + boxSize / 2;
    const centerY = y + boxSize / 2;

    if (Math.abs(centerX - CENTER_X) <= threshold) {
      x = Math.round(CENTER_X - boxSize / 2);
      guideX = CENTER_X;
    } else if (Math.abs(x - SAFE_LEFT_X) <= threshold) {
      x = SAFE_LEFT_X;
      guideX = SAFE_LEFT_X;
    } else if (Math.abs(x + boxSize - SAFE_RIGHT_X) <= threshold) {
      x = SAFE_RIGHT_X - boxSize;
      guideX = SAFE_RIGHT_X;
    }

    if (Math.abs(centerY - CENTER_Y) <= threshold) {
      y = Math.round(CENTER_Y - boxSize / 2);
      guideY = CENTER_Y;
    }
  } else if (anchor === "center") {
    if (Math.abs(x - CENTER_X) <= threshold) {
      x = CENTER_X;
      guideX = CENTER_X;
    }
    if (Math.abs(y - CENTER_Y) <= threshold) {
      y = CENTER_Y;
      guideY = CENTER_Y;
    }
  } else {
    if (Math.abs(x - SAFE_LEFT_X) <= threshold) {
      x = SAFE_LEFT_X;
      guideX = SAFE_LEFT_X;
    } else if (Math.abs(x - CENTER_X) <= threshold) {
      x = CENTER_X;
      guideX = CENTER_X;
    }
    if (Math.abs(y - CENTER_Y) <= threshold) {
      y = CENTER_Y;
      guideY = CENTER_Y;
    }
  }

  return { x, y, guideX, guideY };
}
