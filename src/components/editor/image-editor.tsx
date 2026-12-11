"use client";

import * as React from "react";
import ReactCrop, { type Crop, type PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import {
  Crop as CropIcon,
  ShieldAlert,
  Undo2,
  RotateCcw,
  Check,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface EditedImageResult {
  blob: Blob;
  mimeType: "image/jpeg" | "image/png";
  width: number;
  height: number;
  hasPrivacyBlur: boolean;
}

interface ImageEditorProps {
  open: boolean;
  imageSource: string | null;
  initialMode?: "crop" | "blur";
  onOpenChange: (open: boolean) => void;
  onSave: (result: EditedImageResult) => void;
}

type EditorMode = "crop" | "blur";

interface BlurPoint {
  x: number;
  y: number;
  radius: number;
}

export function ImageEditor({
  open,
  imageSource,
  initialMode = "crop",
  onOpenChange,
  onSave,
}: ImageEditorProps) {
  const [mode, setMode] = React.useState<EditorMode>(initialMode);
  const [crop, setCrop] = React.useState<Crop>();
  const [completedCrop, setCompletedCrop] = React.useState<PixelCrop | null>(
    null
  );
  const [aspect, setAspect] = React.useState<number | undefined>(undefined);
  const [brushSize, setBrushSize] = React.useState<number>(26);
  const [strokes, setStrokes] = React.useState<BlurPoint[][]>([]);
  const [isDrawing, setIsDrawing] = React.useState(false);
  const [croppedDataUrl, setCroppedDataUrl] = React.useState<string | null>(
    null
  );
  const [isExporting, setIsExporting] = React.useState(false);

  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const blurCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const baseCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const preBlurredCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const currentStrokeRef = React.useRef<BlurPoint[]>([]);

  // Reiniciar estado cuando se abre una nueva imagen
  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setCrop(undefined);
      setCompletedCrop(null);
      setAspect(undefined);
      setStrokes([]);
      setCroppedDataUrl(initialMode === "blur" ? imageSource : null);
    }
  }, [open, imageSource, initialMode]);

  const buildCroppedDataUrl = React.useCallback((): string | null => {
    const image = imgRef.current;
    if (!image) return imageSource;

    const naturalW = image.naturalWidth;
    const naturalH = image.naturalHeight;
    if (!naturalW || !naturalH) return imageSource;

    let sx = 0;
    let sy = 0;
    let sw = naturalW;
    let sh = naturalH;

    if (
      completedCrop &&
      completedCrop.width > 10 &&
      completedCrop.height > 10
    ) {
      const scaleX = naturalW / image.width;
      const scaleY = naturalH / image.height;
      sx = Math.round(completedCrop.x * scaleX);
      sy = Math.round(completedCrop.y * scaleY);
      sw = Math.round(completedCrop.width * scaleX);
      sh = Math.round(completedCrop.height * scaleY);
    }

    // Normalizar tamaño máximo de trabajo a 1400px de ancho para fluidez
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return imageSource;

    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas.toDataURL("image/png");
  }, [completedCrop, imageSource]);

  const enterBlurMode = () => {
    const nextUrl = buildCroppedDataUrl();
    setCroppedDataUrl(nextUrl);
    setStrokes([]);
    setMode("blur");
  };

  // Inicializar canvas base + canvas pre-difuminado (blur 12px) al entrar al modo Blur
  const redrawBlurCanvas = React.useCallback((allStrokes: BlurPoint[][]) => {
    const target = blurCanvasRef.current;
    const base = baseCanvasRef.current;
    const blurred = preBlurredCanvasRef.current;
    if (!target || !base || !blurred) return;

    const ctx = target.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(base, 0, 0);

    for (const stroke of allStrokes) {
      for (const pt of stroke) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(blurred, 0, 0);
        ctx.restore();
      }
    }
  }, []);

  React.useEffect(() => {
    if (mode !== "blur" || !croppedDataUrl) return;
    let cancelled = false;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth;
      const h = img.naturalHeight;

      const base = document.createElement("canvas");
      base.width = w;
      base.height = h;
      base.getContext("2d")?.drawImage(img, 0, 0, w, h);
      baseCanvasRef.current = base;

      const blurred = document.createElement("canvas");
      blurred.width = w;
      blurred.height = h;
      const bCtx = blurred.getContext("2d");
      if (bCtx) {
        bCtx.filter = "blur(12px)";
        bCtx.drawImage(img, 0, 0, w, h);
        bCtx.filter = "none";
      }
      preBlurredCanvasRef.current = blurred;

      if (blurCanvasRef.current) {
        blurCanvasRef.current.width = w;
        blurCanvasRef.current.height = h;
        redrawBlurCanvas([]);
      }
    };
    img.src = croppedDataUrl;

    return () => {
      cancelled = true;
    };
  }, [mode, croppedDataUrl, redrawBlurCanvas]);

  React.useEffect(() => {
    if (mode === "blur") {
      redrawBlurCanvas(strokes);
    }
  }, [mode, strokes, redrawBlurCanvas]);

  const getCanvasCoordinates = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): BlurPoint | null => {
    const canvas = blurCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      radius: brushSize * ((scaleX + scaleY) / 2),
    };
  };

  const paintPointImmediate = (pt: BlurPoint) => {
    const target = blurCanvasRef.current;
    const blurred = preBlurredCanvasRef.current;
    if (!target || !blurred) return;
    const ctx = target.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(blurred, 0, 0);
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasCoordinates(e);
    if (!pt) return;
    setIsDrawing(true);
    currentStrokeRef.current = [pt];
    paintPointImmediate(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = getCanvasCoordinates(e);
    if (!pt) return;
    currentStrokeRef.current.push(pt);
    paintPointImmediate(pt);
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (currentStrokeRef.current.length > 0) {
      const committed = [...currentStrokeRef.current];
      currentStrokeRef.current = [];
      setStrokes((prev) => [...prev, committed]);
    }
  };

  const handleUndoStroke = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleResetBlur = () => {
    setStrokes([]);
  };

  const handleConfirmSave = async () => {
    setIsExporting(true);
    try {
      let finalCanvas: HTMLCanvasElement | null = null;
      const hasPrivacyBlur = mode === "blur" && strokes.length > 0;

      if (mode === "blur" && blurCanvasRef.current) {
        finalCanvas = blurCanvasRef.current;
      } else {
        const dataUrl = buildCroppedDataUrl();
        if (!dataUrl) return;
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Error al preparar imagen."));
          el.src = dataUrl;
        });
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d")?.drawImage(img, 0, 0);
        finalCanvas = c;
      }

      if (!finalCanvas) return;

      const width = finalCanvas.width;
      const height = finalCanvas.height;

      const blob = await new Promise<Blob>((resolve, reject) => {
        finalCanvas!.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error("No se pudo generar el archivo de imagen."));
          },
          "image/jpeg",
          0.9
        );
      });

      onSave({
        blob,
        mimeType: "image/jpeg",
        width,
        height,
        hasPrivacyBlur,
      });
      onOpenChange(false);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>Editor de Evidencia (Recorte y Privacidad)</DialogTitle>
            <Badge variant="sena">Ley 1581 de 2012 · Blur 12px local</Badge>
          </div>
          <DialogDescription>
            Recorta el área relevante y difumina cédulas, teléfonos, correos o
            rostros antes de incrustar la evidencia en el informe.
          </DialogDescription>
        </DialogHeader>

        {/* Selector de modo */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "crop" ? "default" : "outline"}
              onClick={() => setMode("crop")}
            >
              <CropIcon className="h-4 w-4" />
              1. Recortar
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "blur" ? "default" : "outline"}
              onClick={enterBlurMode}
            >
              <ShieldAlert className="h-4 w-4" />
              2. Difuminar Datos (Blur 12px)
            </Button>
          </div>

          {mode === "crop" ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500">Proporción:</span>
              {[
                { label: "Libre", value: undefined },
                { label: "4:3", value: 4 / 3 },
                { label: "16:9", value: 16 / 9 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setAspect(preset.value)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                    aspect === preset.value
                      ? "bg-[#39A900] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2 font-medium text-slate-700">
                Pincel: {brushSize}px
                <input
                  type="range"
                  min={14}
                  max={48}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="accent-[#39A900]"
                />
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={strokes.length === 0}
                onClick={handleUndoStroke}
              >
                <Undo2 className="h-3.5 w-3.5" />
                Deshacer
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={strokes.length === 0}
                onClick={handleResetBlur}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar blur
              </Button>
            </div>
          )}
        </div>

        {/* Área de lienzo */}
        <div className="flex min-h-[300px] max-h-[54vh] items-center justify-center overflow-auto rounded-xl border border-slate-200 bg-slate-900/5 p-3">
          {imageSource && mode === "crop" && (
            <ReactCrop
              crop={crop}
              onChange={(c) => setCrop(c)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={aspect}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={imageSource}
                alt="Evidencia a recortar"
                className="max-h-[48vh] w-auto object-contain"
              />
            </ReactCrop>
          )}

          {mode === "blur" && (
            <div className="relative flex flex-col items-center">
              <canvas
                ref={blurCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="max-h-[48vh] max-w-full cursor-crosshair touch-none rounded-lg shadow-sm"
                aria-label="Lienzo de difuminado de datos sensibles"
              />
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                <Sparkles className="h-3.5 w-3.5 text-[#39A900]" />
                Arrastra sobre datos sensibles para aplicar difuminado permanente
                de 12px.
              </p>
            </div>
          )}
        </div>

        {/* Acciones finales */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            {strokes.length > 0
              ? `Privacidad aplicada: ${strokes.length} trazo(s) de difuminado.`
              : "Procesamiento 100% local en memoria del navegador."}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            {mode === "crop" && (
              <Button
                type="button"
                variant="secondary"
                onClick={enterBlurMode}
              >
                <ShieldAlert className="h-4 w-4 text-[#2E8700]" />
                Ir a Difuminar
              </Button>
            )}
            <Button
              type="button"
              onClick={handleConfirmSave}
              disabled={isExporting || !imageSource}
            >
              <Check className="h-4 w-4" />
              {isExporting ? "Guardando..." : "Guardar Evidencia"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
