import * as React from "react";
import { cn } from "@/components/ui/cn";

export type StatusPillVariant = "sena" | "violet" | "neutral" | "warning";

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusPillVariant;
  dot?: boolean;
  mono?: boolean;
}

const PILL_VARIANTS: Record<StatusPillVariant, string> = {
  sena: "border-emerald-200 bg-emerald-50 text-emerald-700",
  violet: "border-violet-200 bg-violet-50 text-violet-700",
  neutral: "border-slate-200/90 bg-white text-slate-600 shadow-2xs",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
};

export function StatusPill({
  variant = "sena",
  dot = false,
  mono = false,
  className,
  children,
  ...props
}: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        PILL_VARIANTS[variant],
        mono && "font-mono",
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            variant === "warning"
              ? "bg-amber-500"
              : variant === "violet"
              ? "bg-violet-600"
              : "bg-[#39A900]"
          )}
        />
      )}
      {children}
    </span>
  );
}
