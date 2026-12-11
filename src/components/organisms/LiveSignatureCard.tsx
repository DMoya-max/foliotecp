"use client";

import * as React from "react";
import SignatureCanvas from "react-signature-canvas";
import { Eraser, Image as ImageIcon, BadgeCheck } from "lucide-react";
import { ActionButton, GlassCard, StatusPill } from "@/components/atoms";
import {
  trimSignatureCanvas,
  processUploadedPngSignature,
} from "@/features/signature";

export interface LiveSignatureCardProps {
  fullName: string;
  documentId: string;
  hasSavedSignature: boolean;
  signaturePreviewUrl: string | null;
  onSaveSignatureBlob: (blob: Blob) => Promise<void>;
  onClearSignature: () => void;
  onSyncProfile: () => Promise<void>;
}

async function normalizeSignatureViaBackend(blob: Blob): Promise<Blob> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return blob;
  }
  try {
    const fd = new FormData();
    fd.append("file", blob, "firma.png");
    const res = await fetch("/api/normalizar-firma", {
      method: "POST",
      body: fd,
    });
    if (!res.ok) return blob;
    const normalizedBlob = await res.blob();
    return normalizedBlob.size > 0 ? normalizedBlob : blob;
  } catch {
    return blob;
  }
}

export function LiveSignatureCard({
  fullName,
  documentId,
  hasSavedSignature,
  signaturePreviewUrl,
  onSaveSignatureBlob,
  onClearSignature,
  onSyncProfile,
}: LiveSignatureCardProps) {
  const [hasNewStrokes, setHasNewStrokes] = React.useState(false);
  const [isNormalizing, setIsNormalizing] = React.useState(false);
  const [canvasSize, setCanvasSize] = React.useState({ width: 680, height: 142 });
  const sigRef = React.useRef<SignatureCanvas | null>(null);
  const canvasWrapperRef = React.useRef<HTMLDivElement | null>(null);
  const pngInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    const wrapper = canvasWrapperRef.current;
    if (!wrapper) return;

    const syncSize = () => {
      const nextWidth = Math.max(240, Math.round(wrapper.clientWidth));
      const nextHeight = Math.max(120, Math.round(wrapper.clientHeight || 142));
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
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  const handleClear = () => {
    sigRef.current?.clear();
    setHasNewStrokes(false);
    onClearSignature();
  };

  const handleUploadPng = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsNormalizing(true);
    try {
      const localBlob = await processUploadedPngSignature(file);
      const blob = await normalizeSignatureViaBackend(localBlob);
      setHasNewStrokes(false);
      await onSaveSignatureBlob(blob);
    } finally {
      setIsNormalizing(false);
      if (pngInputRef.current) pngInputRef.current.value = "";
    }
  };

  const handleSave = async () => {
    const pad = sigRef.current;
    if (pad && !pad.isEmpty()) {
      const trimmed = trimSignatureCanvas(pad.getCanvas(), 12);
      if (trimmed) {
        setIsNormalizing(true);
        try {
          const localBlob = await new Promise<Blob | null>((resolve) =>
            trimmed.toBlob((b) => resolve(b), "image/png")
          );
          if (localBlob) {
            const blob = await normalizeSignatureViaBackend(localBlob);
            setHasNewStrokes(false);
            pad.clear();
            await onSaveSignatureBlob(blob);
            return;
          }
        } finally {
          setIsNormalizing(false);
        }
      }
    }
    await onSyncProfile();
  };

  return (
    <GlassCard className="flex flex-col justify-between lg:col-span-7">
      <div>
        <h2 className="text-sm font-bold text-slate-900">
          Firma Digital en Vivo
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Mesa de trazado vectorial de alta precisión para inyección en PDF y
          Word.
        </p>
        <StatusPill variant="sena" dot className="mt-2">
          {hasSavedSignature
            ? "Guardada en Perfil Local"
            : "Traza o sube tu firma"}
        </StatusPill>

        {/* Lienzo Vectorial 600 DPI */}
        <div className="relative my-4 flex h-[195px] flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-[#FAFBFB]">
          <span className="pointer-events-none absolute left-3.5 top-3 font-mono text-[10px] uppercase tracking-widest text-slate-400">
            LIENZO VECTORIAL • 600 DPI
          </span>

          <div ref={canvasWrapperRef} className="relative h-[142px] w-full">
            {signaturePreviewUrl && !hasNewStrokes && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={signaturePreviewUrl}
                  alt="Firma guardada"
                  className="max-h-24 max-w-[70%] object-contain"
                />
              </div>
            )}

            <SignatureCanvas
              ref={sigRef}
              clearOnResize={false}
              penColor="#0F172A"
              minWidth={1.4}
              maxWidth={2.6}
              onBegin={() => setHasNewStrokes(true)}
              canvasProps={{
                width: canvasSize.width,
                height: canvasSize.height,
                className:
                  "h-full w-full cursor-crosshair touch-none bg-transparent",
                "aria-label": "Lienzo de firma digital",
              }}
            />
          </div>

          <div className="pointer-events-none w-4/5 max-w-[288px] border-b border-slate-200" />
          <p className="pointer-events-none mt-1.5 max-w-[90%] truncate font-mono text-[10px] text-slate-400">
            {fullName.trim() || "Nombre del contratista"} • C.C.{" "}
            {documentId.trim() || "Sin documento"}
          </p>
        </div>
      </div>

      {/* Footer de Acciones */}
      <div className="flex flex-col justify-between gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="min-h-[40px] flex-1 justify-center sm:min-h-0 sm:flex-initial"
          >
            <Eraser className="h-3.5 w-3.5 text-slate-500" />
            Limpiar
          </ActionButton>

          <input
            ref={pngInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUploadPng}
            className="hidden"
          />
          <ActionButton
            type="button"
            variant="outline"
            size="sm"
            onClick={() => pngInputRef.current?.click()}
            className="min-h-[40px] flex-1 justify-center sm:min-h-0 sm:flex-initial"
          >
            <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
            Subir PNG
          </ActionButton>
        </div>

        <ActionButton
          type="button"
          variant="sena"
          size="sm"
          disabled={isNormalizing}
          onClick={handleSave}
          className="min-h-[44px] w-full justify-center px-4 sm:min-h-0 sm:w-auto"
        >
          <BadgeCheck className="h-4 w-4" />
          {isNormalizing ? "Normalizando PNG..." : "Guardar Firma en Perfil"}
        </ActionButton>
      </div>
    </GlassCard>
  );
}
