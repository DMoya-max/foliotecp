"use client";

import { cn } from "@/components/ui/cn";

export interface OrbitStepButtonProps {
  order: number;
  isActive: boolean;
  isReady: boolean;
  onClick: () => void;
}

export function OrbitStepButton({
  order,
  isActive,
  isReady,
  onClick,
}: OrbitStepButtonProps) {
  const code = String(order).padStart(2, "0");

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full font-mono text-sm transition-all",
        isActive
          ? "bg-[#39A900] font-bold text-white shadow-sm ring-2 ring-[#39A900]/30"
          : isReady
          ? "border border-emerald-200/80 bg-emerald-50 font-semibold text-emerald-700 hover:bg-emerald-100"
          : "border border-slate-200 bg-white font-medium text-slate-600 hover:bg-slate-50"
      )}
      title={`Obligación ${code}`}
    >
      {code}
    </button>
  );
}
