"use client";

import { Upload, Crop, ShieldAlert, Frame } from "lucide-react";
import { cn } from "@/components/ui/cn";

export interface EvidenceToolbarProps {
  framed: boolean;
  width: number;
  height: number;
  onUploadClick: () => void;
  onCropClick: () => void;
  onBlurClick: () => void;
  onToggleFrame: () => void;
}

export function EvidenceToolbar({
  framed,
  width,
  height,
  onUploadClick,
  onCropClick,
  onBlurClick,
  onToggleFrame,
}: EvidenceToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-2.5 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <Upload className="h-3 w-3 text-slate-500" />
          Cargar captura
        </button>
        <button
          type="button"
          onClick={onCropClick}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <Crop className="h-3 w-3 text-slate-500" />
          Recortar
        </button>
        <button
          type="button"
          onClick={onBlurClick}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <ShieldAlert className="h-3 w-3 text-slate-500" />
          Difuminar datos
        </button>
        <button
          type="button"
          onClick={onToggleFrame}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
            framed
              ? "border-[#BBE3AE] bg-[#EAF7E6] text-[#1F6E00]"
              : "border-slate-200 bg-white text-slate-600"
          )}
        >
          <Frame className="h-3 w-3" />
          Estilo de marco
        </button>
      </div>

      <span className="font-mono text-[10px] text-slate-400">
        {width} × {height}
      </span>
    </div>
  );
}
