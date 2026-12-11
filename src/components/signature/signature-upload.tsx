"use client";

import * as React from "react";
import { Upload, CheckCircle2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface SignatureUploadProps {
  currentSignature: Blob | null;
  onSave: (blob: Blob) => void;
  onClearSaved?: () => void;
}

async function processUploadedSignature(
  file: File,
  removeLightBackground: boolean
): Promise<Blob> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen."));
      el.src = imageUrl;
    });

    const maxW = 800;
    const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas no disponible.");

    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const { data } = imgData;

    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        let a = data[idx + 3];

        if (removeLightBackground && r > 225 && g > 225 && b > 225) {
          data[idx + 3] = 0;
          a = 0;
        }

        if (a > 12) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const outCanvas = document.createElement("canvas");
    if (maxX >= minX && maxY >= minY) {
      const pad = 10;
      const cropX = Math.max(0, minX - pad);
      const cropY = Math.max(0, minY - pad);
      const cropW = Math.min(w - cropX, maxX - minX + 1 + pad * 2);
      const cropH = Math.min(h - cropY, maxY - minY + 1 + pad * 2);
      outCanvas.width = cropW;
      outCanvas.height = cropH;
      outCanvas
        .getContext("2d")
        ?.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
    } else {
      outCanvas.width = w;
      outCanvas.height = h;
      outCanvas.getContext("2d")?.drawImage(canvas, 0, 0);
    }

    return await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Error exportando PNG de firma."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export function SignatureUpload({
  currentSignature,
  onSave,
  onClearSaved,
}: SignatureUploadProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [removeBg, setRemoveBg] = React.useState(true);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!currentSignature) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(currentSignature);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [currentSignature]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsProcessing(true);
    try {
      const blob = await processUploadedSignature(file, removeBg);
      onSave(blob);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo procesar la firma."
      );
    } finally {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="space-y-0.5">
          <Label htmlFor="remove-white-bg" className="text-sm font-semibold">
            Eliminar fondo blanco automáticamente
          </Label>
          <p className="text-xs text-slate-500">
            Convierte el fondo claro en transparente y recorta los márgenes.
          </p>
        </div>
        <Switch
          id="remove-white-bg"
          checked={removeBg}
          onCheckedChange={setRemoveBg}
        />
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
        <Upload className="h-8 w-8 text-[#39A900]" />
        <p className="mt-2 text-sm font-semibold text-slate-800">
          Sube tu firma digitalizada (PNG o JPG)
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Se procesa 100% en tu navegador y nunca se envía a servidores.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          disabled={isProcessing}
          onClick={() => inputRef.current?.click()}
        >
          {isProcessing ? "Procesando firma..." : "Seleccionar archivo"}
        </Button>

        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>

      {previewUrl && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#2E8700]">
              <CheckCircle2 className="h-4 w-4" />
              Firma lista para el documento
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
                Quitar
              </Button>
            )}
          </div>
          <div className="mt-3 flex min-h-20 items-center justify-center rounded-lg border border-slate-200 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Firma digitalizada cargada"
              className="max-h-20 max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
