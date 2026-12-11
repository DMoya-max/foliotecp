import * as React from "react";
import { cn } from "@/components/ui/cn";

export interface GlassCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "section" | "div" | "aside";
}

export function GlassCard({
  as: Tag = "section",
  className,
  children,
  ...props
}: GlassCardProps) {
  return (
    <Tag
      className={cn(
        "rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur-md lg:p-7",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
