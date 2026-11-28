"use client";

import { useEffect, useRef, useState } from "react";
import { EyeOff, RotateCcw, Square, Trash2, Upload, X } from "lucide-react";
import type { ScreenshotBox } from "@/types/workflow";

type BoxAnnotation = ScreenshotBox;

interface ScreenshotEditorModalProps {
  open: boolean;
  sectionTitle: string;
  initialImageUrl?: string;
  initialBoxes?: ScreenshotBox[];
  onClose: () => void;
  onSave: (
    dataUrl: string,
    redBoxCount: number,
    boxes?: ScreenshotBox[]
  ) => void;
}

export function ScreenshotEditorModal({
  open,
  sectionTitle,
  initialImageUrl,
  initialBoxes,
  onClose,
  onSave,
}: ScreenshotEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(
    initialImageUrl ?? null
  );
  const [tool, setTool] = useState<"redact" | "redbox">("redact");
  const [boxes, setBoxes] = useState<BoxAnnotation[]>(initialBoxes ?? []);
  const [draftBox, setDraftBox] = useState<BoxAnnotation | null>(null);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    setImageSrc(initialImageUrl ?? null);
    setBoxes(initialBoxes ? initialBoxes.map((b) => ({ ...b })) : []);
    setDraftBox(null);
  }, [initialImageUrl, initialBoxes, open]);

  const redraw = (
    img: HTMLImageElement | null,
    list: BoxAnnotation[],
    current: BoxAnnotation | null
  ) => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = img.naturalWidth || 960;
    canvas.height = img.naturalHeight || 540;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const all = current ? [...list, current] : list;
    let redIndex = 0;

    for (const box of all) {
      const rx = box.w < 0 ? box.x + box.w : box.x;
      const ry = box.h < 0 ? box.y + box.h : box.y;
      const rw = Math.abs(box.w);
      const rh = Math.abs(box.h);
      if (rw < 4 || rh < 4) continue;

      if (box.tool === "redact") {
        // Crisp dark privacy mask + subtle mosaic stripes
        ctx.fillStyle = "#18181b";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.fillStyle = "#27272a";
        const cell = Math.max(8, Math.round(Math.min(rw, rh) / 4));
        for (let x = rx; x < rx + rw; x += cell * 2) {
          for (let y = ry; y < ry + rh; y += cell * 2) {
            ctx.fillRect(x, y, Math.min(cell, rx + rw - x), Math.min(cell, ry + rh - y));
          }
        }
      } else {
        redIndex += 1;
        const lineWidth = Math.max(4, Math.round(canvas.width / 220));
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(rx, ry, rw, rh);

        const radius = Math.max(14, Math.round(canvas.width / 55));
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
  };

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      redraw(img, boxes, draftBox);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    redraw(imgRef.current, boxes, draftBox);
  }, [boxes, draftBox]);

  if (!open) return null;

  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageSrc(reader.result);
        setBoxes([]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!imageSrc) return;
    const pt = getCanvasPoint(e);
    setDrawing(true);
    setDraftBox({
      id: `box-${Date.now()}`,
      tool,
      x: pt.x,
      y: pt.y,
      w: 0,
      h: 0,
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing || !draftBox) return;
    const pt = getCanvasPoint(e);
    setDraftBox({
      ...draftBox,
      w: pt.x - draftBox.x,
      h: pt.y - draftBox.y,
    });
  };

  const handleMouseUp = () => {
    if (!drawing || !draftBox) return;
    setDrawing(false);
    if (Math.abs(draftBox.w) > 8 && Math.abs(draftBox.h) > 8) {
      setBoxes((prev) => [...prev, draftBox]);
    }
    setDraftBox(null);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return;
    const dataUrl = canvas.toDataURL("image/png");
    const redCount = boxes.filter((b) => b.tool === "redbox").length;
    onSave(dataUrl, redCount, boxes);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="真实截图脱敏与红框标注"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              真实截图脱敏与标注
            </h2>
            <p className="text-xs text-zinc-500">
              当前段落：{sectionTitle || "正文段落"}（拖拽打码脱敏敏感信息 或画红框标重点）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭截图编辑器"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/60 px-6 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50">
              <Upload className="h-3.5 w-3.5" />
              上传本地截图
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setTool("redact")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                tool === "redact"
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              脱敏遮盖
            </button>

            <button
              type="button"
              onClick={() => setTool("redbox")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                tool === "redbox"
                  ? "bg-red-600 text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              红框标号
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBoxes((prev) => prev.slice(0, -1))}
              disabled={boxes.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              撤销
            </button>
            <button
              type="button"
              onClick={() => setBoxes([])}
              disabled={boxes.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空
            </button>
          </div>
        </div>

        {/* Canvas area */}
        <div className="flex flex-1 items-center justify-center overflow-auto bg-zinc-100/80 p-6">
          {!imageSrc ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 bg-white px-12 py-16 text-center transition hover:border-indigo-400">
              <Upload className="h-7 w-7 text-zinc-400" />
              <span className="text-sm font-medium text-zinc-700">
                点击选择一张真实截图
              </span>
              <span className="text-xs text-zinc-400">
                支持直接在图上拖拽打码脱敏或画红框标序号
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <canvas
              ref={canvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="max-h-[55vh] max-w-full cursor-crosshair rounded-lg border border-zinc-300 bg-white shadow-sm"
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!imageSrc}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-40"
          >
            保存脱敏截图到段落
          </button>
        </div>
      </div>
    </div>
  );
}
