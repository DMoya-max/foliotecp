"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  TopCornerCapsules,
  BottomStationDock,
} from "@/components/organisms";
import type { WizardStep } from "@/types";

export interface SpatialAppTemplateProps {
  brandHref?: string;
  contractorName: string;
  contractLabel: string;
  signatureUrl: string | null;
  currentStep?: WizardStep | null;
  centerContent?: boolean;
  showBottomDock?: boolean;
  hasGeminiKey?: boolean;
  onOpenAiConfig?: () => void;
  children: React.ReactNode;
}

export function SpatialAppTemplate({
  brandHref = "/app/paso-1",
  contractorName,
  contractLabel,
  signatureUrl,
  currentStep = null,
  centerContent = false,
  showBottomDock,
  hasGeminiKey = false,
  onOpenAiConfig,
  children,
}: SpatialAppTemplateProps) {
  const pathname = usePathname();
  const shouldShowDock =
    showBottomDock !== undefined
      ? showBottomDock
      : Boolean(pathname?.startsWith("/app"));
  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-[#F5F7F8] text-slate-900">
      {/* Fondo espacial luminoso: verde SENA arriba-izquierda + lavanda suave derecha */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#F5F7F8]"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 46% 58% at 8% 22%, rgba(57, 169, 0, 0.14) 0%, rgba(57, 169, 0, 0.05) 45%, transparent 78%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 44% 56% at 94% 68%, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.04) 45%, transparent 78%)",
          }}
        />
      </div>

      {/* Cápsulas Flotantes Fijas en las Esquinas Superiores */}
      <TopCornerCapsules
        brandHref={brandHref}
        contractorName={contractorName}
        contractLabel={contractLabel}
        signatureUrl={signatureUrl}
        hasGeminiKey={hasGeminiKey}
        onOpenAiConfig={onOpenAiConfig}
      />

      {/* Contenedor Principal Central (fluido en móvil, w-[86%] max-w-[1460px] en escritorio) */}
      <div
        className={`mx-auto flex w-[94%] max-w-[1460px] flex-1 flex-col pt-20 sm:w-[90%] sm:pt-24 lg:w-[86%] print:w-full print:max-w-none print:pt-0 print:pb-0 ${
          shouldShowDock ? "pb-28" : "pb-10 sm:pb-12"
        } ${centerContent ? "justify-center" : ""}`}
      >
        <main className={centerContent ? "w-full min-w-0" : "w-full min-w-0 flex-1"}>
          {children}
        </main>
      </div>

      {/* Dock de Navegación Inferior Flotante (4 Estaciones, solo en /app) */}
      {shouldShowDock && <BottomStationDock currentStep={currentStep} />}
    </div>
  );
}
