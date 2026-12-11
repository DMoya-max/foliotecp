"use client";

import Link from "next/link";
import { Check, UserCheck, CalendarRange, ClipboardList, FileCheck2 } from "lucide-react";
import { cn } from "@/components/ui/cn";
import type { WizardStep } from "@/types";

interface StepConfig {
  step: WizardStep;
  label: string;
  shortLabel: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEPS: StepConfig[] = [
  {
    step: 1,
    label: "Perfil y Firma",
    shortLabel: "Perfil",
    description: "Contrato, obligaciones y firma",
    href: "/app/paso-1",
    icon: UserCheck,
  },
  {
    step: 2,
    label: "Periodo y Planilla",
    shortLabel: "Periodo",
    description: "Fechas, PILA y desplazamientos",
    href: "/app/paso-2",
    icon: CalendarRange,
  },
  {
    step: 3,
    label: "Obligaciones y Anexos",
    shortLabel: "Obligaciones",
    description: "Acciones, IA y evidencias",
    href: "/app/paso-3",
    icon: ClipboardList,
  },
  {
    step: 4,
    label: "Auditoría y Exportación",
    shortLabel: "Exportar",
    description: "Revisión y descarga .docx/.pdf",
    href: "/app/paso-4",
    icon: FileCheck2,
  },
];

interface StepIndicatorProps {
  currentStep: WizardStep;
  completion: Record<WizardStep, boolean>;
  orientation?: "horizontal" | "vertical";
}

export function StepIndicator({
  currentStep,
  completion,
  orientation = "horizontal",
}: StepIndicatorProps) {
  if (orientation === "vertical") {
    return (
      <nav aria-label="Pasos del informe" className="space-y-1.5">
        {STEPS.map((item) => {
          const isActive = currentStep === item.step;
          const isDone = completion[item.step];
          const Icon = item.icon;
          return (
            <Link
              key={item.step}
              href={item.href}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-3 transition-all",
                isActive
                  ? "border-[#39A900] bg-[#E8F5E1]/70 shadow-xs"
                  : "border-transparent hover:border-slate-200 hover:bg-slate-50"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  isDone
                    ? "bg-[#39A900] text-white"
                    : isActive
                    ? "border-2 border-[#39A900] bg-white text-[#2E8700]"
                    : "bg-slate-200 text-slate-600"
                )}
              >
                {isDone ? <Check className="h-4 w-4" /> : item.step}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      isActive || isDone ? "text-[#2E8700]" : "text-slate-400"
                    )}
                  />
                  <span
                    className={cn(
                      "truncate text-sm font-semibold",
                      isActive ? "text-[#0F172A]" : "text-slate-700"
                    )}
                  >
                    {item.label}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Pasos del informe" className="w-full">
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((item) => {
          const isActive = currentStep === item.step;
          const isDone = completion[item.step];
          return (
            <li key={item.step}>
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-colors sm:flex-row sm:justify-center sm:gap-2",
                  isActive
                    ? "border-[#39A900] bg-[#E8F5E1] text-[#1E5A00]"
                    : isDone
                    ? "border-[#39A900]/30 bg-white text-slate-800 hover:bg-slate-50"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    isDone
                      ? "bg-[#39A900] text-white"
                      : isActive
                      ? "bg-[#39A900] text-white"
                      : "bg-slate-200 text-slate-600"
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : item.step}
                </span>
                <span className="mt-1 text-[11px] font-semibold leading-tight sm:mt-0 sm:text-xs">
                  {item.shortLabel}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
