"use client";

import * as React from "react";
import SignatureCanvas from "react-signature-canvas";
import { Eraser, Check, PenTool, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlobUrl } from "@/hooks/use-blob-url";

interface SignaturePadProps {
  currentSignature: Blob | null;
  onSave: (blob: Blob) => void;
  onClearSaved?: () => void;
}

/**
 * Recorta automáticamente los márgenes transparentes alrededor de la firma
 * dejando un padding uniforme para que luzca nítida en el formato GCCON-F-087 V3.
 */
function trimSignatureCanvas(
  source: HTMLCanvasElement,
  padding = 12
): HTMLCanvasElement | null {
  const ctx = source.getContext("2d");
  if (!ctx) return null;

  const { width, height } = source;
  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + padding * 2);

  const trimmed = document.createElement("canvas");
  trimmed.width = cropW;
  trimmed.height = cropH;
  const trimCtx = trimmed.getContext("2d");
  if (!trimCtx) return null;

  trimCtx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return trimmed;
}

export function SignaturePad({
  currentSignature,
  onSave,
  onClearSaved,
}: SignaturePadProps) {
  const sigRef = React.useRef<SignatureCanvas | null>(null);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = React.useState({ width: 560, height: 176 });
  const [hasStrokes, setHasStrokes] = React.useState(false);
  const previewUrl = useBlobUrl(currentSignature);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const syncSize = () => {
      const nextWidth = Math.max(240, Math.round(el.clientWidth));
      const nextHeight = Math.max(140, Math.round(el.clientHeight || 176));
      setCanvasSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    syncSize();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const pad = sigRef.current;
      const savedData = pad && !pad.isEmpty() ? pad.toData() : null;
      syncSize();
      if (savedData && savedData.length > 0) {
        requestAnimationFrame(() => {
          sigRef.current?.fromData(savedData);
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleClearCanvas = () => {
    sigRef.current?.clear();
    setHasStrokes(false);
    setFeedback(null);
  };

  const handleSaveSignature = () => {
    const pad = sigRef.current;
    if (!pad || pad.isEmpty()) {
      setFeedback("Dibuja tu firma en el recuadro antes de guardar.");
      return;
    }

    const rawCanvas = pad.getCanvas();
    const trimmed = trimSignatureCanvas(rawCanvas, 14);
    if (!trimmed) {
      setFeedback("No se detectaron trazos válidos en el lienzo.");
      return;
    }

    trimmed.toBlob((blob) => {
      if (!blob) return;
      onSave(blob);
      setFeedback("Firma recortada y guardada localmente en IndexedDB.");
    }, "image/png");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-2 transition focus-within:border-[#39A900]">
        <div className="mb-1.5 flex items-center justify-between px-2 pt-1 text-xs text-slate-500">
          <span className="flex items-center gap-1.5 font-medium text-slate-700">
            <PenTool className="h-3.5 w-3.5 text-[#39A900]" />
            Firma aquí con mouse, lápiz o dedo
          </span>
          <span>Auto-recorte PNG transparente</span>
        </div>

        <div
          ref={containerRef}
          className="relative h-44 w-full overflow-hidden rounded-lg bg-slate-50/70"
        >
          <SignatureCanvas
            ref={sigRef}
            clearOnResize={false}
            penColor="#0F172A"
            minWidth={1.4}
            maxWidth={2.8}
            onEnd={() => {
              setHasStrokes(true);
              setFeedback(null);
            }}
            canvasProps={{
              width: canvasSize.width,
              height: canvasSize.height,
              className:
                "w-full h-full touch-none cursor-crosshair bg-transparent",
              "aria-label": "Lienzo de firma digital",
            }}
          />
          <div className="pointer-events-none absolute inset-x-8 bottom-6 border-b border-slate-300/80" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearCanvas}
          >
            <Eraser className="h-4 w-4" />
            Limpiar lienzo
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSaveSignature}
            disabled={!hasStrokes}
          >
            <Check className="h-4 w-4" />
            Aplicar y Recortar Firma
          </Button>
        </div>

        {feedback && (
          <p className="text-xs font-medium text-[#2E8700]">{feedback}</p>
        )}
      </div>

      {previewUrl && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Vista previa de firma guardada
            </span>
            {onClearSaved && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearSaved}
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar firma
              </Button>
            )}
          </div>
          <div className="mt-3 flex min-h-20 items-center justify-center rounded-lg border border-slate-200 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Vista previa de firma del contratista"
              className="max-h-20 max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
