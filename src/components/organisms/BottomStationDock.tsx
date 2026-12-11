"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import type { WizardStep } from "@/types";

const DOCK_STATIONS: Array<{
  step: WizardStep;
  code: string;
  label: string;
  href: string;
}> = [
  { step: 1, code: "01", label: "Perfil y Firma", href: "/app/paso-1" },
  { step: 2, code: "02", label: "Periodo", href: "/app/paso-2" },
  { step: 3, code: "03", label: "Tarjetas y Evidencias", href: "/app/paso-3" },
  { step: 4, code: "04", label: "Vista Previa SENA", href: "/app/paso-4" },
];

export interface BottomStationDockProps {
  currentStep?: WizardStep | null;
}

export function BottomStationDock({
  currentStep = null,
}: BottomStationDockProps) {
  const [isHovering, setIsHovering] = React.useState(false);
  const dockRef = React.useRef<HTMLElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = dockRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const normX = (x / Math.max(rect.width, 1) - 0.5) * 2;
    const normY = (y / Math.max(rect.height, 1) - 0.5) * 2;

    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--sx", `${(-normX * 18).toFixed(1)}px`);
    el.style.setProperty("--sy", `${(14 - normY * 6).toFixed(1)}px`);
    el.style.setProperty("--tx", `${(normX * 3).toFixed(1)}px`);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    const el = dockRef.current;
    if (!el) return;
    el.style.setProperty("--sx", "0px");
    el.style.setProperty("--sy", "12px");
    el.style.setProperty("--tx", "0px");
  };

  return (
    <div className="no-print fixed bottom-6 left-1/2 z-50 w-[92%] max-w-[920px] -translate-x-1/2">
      <nav
        ref={dockRef}
        aria-label="Navegación de estaciones FolioTec"
        onMouseEnter={() => setIsHovering(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          {
            "--mx": "50%",
            "--my": "50%",
            "--sx": "0px",
            "--sy": "12px",
            "--tx": "0px",
            transform: isHovering
              ? "translate3d(var(--tx), -3px, 0)"
              : "translate3d(0, 0, 0)",
            boxShadow: isHovering
              ? "var(--sx) var(--sy) 40px -4px rgba(57, 169, 0, 0.28), var(--sx) 10px 24px -4px rgba(15, 23, 42, 0.12), inset 0 1px 1px rgba(255, 255, 255, 1)"
              : "0 14px 36px rgba(57, 169, 0, 0.14), 0 8px 20px rgba(15, 23, 42, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.95)",
          } as React.CSSProperties
        }
        className="relative grid grid-cols-4 gap-2 overflow-hidden rounded-full border border-white/90 bg-gradient-to-br from-[#EAF7E6]/85 via-white/80 to-[#E6F6E0]/80 p-2 ring-1 ring-[#39A900]/30 backdrop-blur-xl transition-[transform,box-shadow,border-color] duration-200 ease-out hover:ring-[#39A900]/50"
      >
        {/* Sombra/brillo líquido verde-cristal que sigue el cursor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: isHovering ? 1 : 0,
            background:
              "radial-gradient(280px circle at var(--mx) var(--my), rgba(57, 169, 0, 0.24) 0%, rgba(255, 255, 255, 0.58) 40%, transparent 72%)",
          }}
        />

        {DOCK_STATIONS.map((station) => {
          const isActive = currentStep === station.step;
          return (
            <Link
              key={station.step}
              href={station.href}
              className={cn(
                "relative z-10 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "border border-[#2E8700]/40 bg-[#39A900] font-semibold text-white shadow-[0_6px_18px_rgba(57,169,0,0.38),inset_0_1px_0_rgba(255,255,255,0.28)]"
                  : "border border-transparent text-slate-700 hover:bg-white/70 hover:text-slate-950"
              )}
            >
              <span
                className={cn(
                  "font-mono text-xs",
                  isActive ? "font-bold text-white/90" : "text-slate-500"
                )}
              >
                {station.code}
              </span>
              <span>{station.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
