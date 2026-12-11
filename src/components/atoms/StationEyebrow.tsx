import * as React from "react";
import { cn } from "@/components/ui/cn";

export interface StationEyebrowProps
  extends React.HTMLAttributes<HTMLParagraphElement> {
  accent?: "muted" | "sena";
}

export function StationEyebrow({
  accent = "sena",
  className,
  children,
  ...props
}: StationEyebrowProps) {
  return (
    <p
      className={cn(
        "font-mono text-[10px] font-semibold uppercase tracking-[0.14em]",
        accent === "sena" ? "text-[#2E8700]" : "text-slate-400",
        className
      )}
      {...props}
    >
      {children}
    </p>
  );
}
