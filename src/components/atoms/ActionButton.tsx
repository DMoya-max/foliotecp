"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";

export type ActionButtonVariant = "sena" | "ai" | "outline";

export interface ActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ActionButtonVariant;
  size?: "sm" | "md" | "lg";
}

const VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  sena: "bg-[#39A900] hover:bg-[#2E8700] text-white shadow-[0_4px_14px_rgba(57,169,0,0.3)]",
  ai: "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-[0_4px_14px_rgba(124,58,237,0.35)] hover:shadow-[0_6px_20px_rgba(124,58,237,0.5)]",
  outline:
    "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs",
};

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "px-3 py-2 text-xs rounded-xl",
  md: "px-4 py-2.5 text-xs rounded-xl",
  lg: "h-12 px-6 text-sm rounded-xl",
};

export function ActionButton({
  variant = "sena",
  size = "md",
  className,
  children,
  ...props
}: ActionButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 font-semibold transition-all duration-300 disabled:pointer-events-none disabled:opacity-60",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
