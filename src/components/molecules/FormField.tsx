"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";

export interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  placeholder?: string;
  mono?: boolean;
  className?: string;
}

export function FormField({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  mono = false,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={id} className="block text-[11px] font-medium text-slate-500">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-[#39A900] focus:ring-2 focus:ring-[#39A900]/15",
          mono && "font-mono"
        )}
      />
    </div>
  );
}
