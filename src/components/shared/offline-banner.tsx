"use client";

import { WifiOff, HardDrive, CheckCircle2 } from "lucide-react";
import { useOffline } from "@/hooks/use-offline";

export function OfflineBanner() {
  const { isOffline } = useOffline();

  if (isOffline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="no-print border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-950"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-medium">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Modo Sin Conexión activo:</strong> Puedes seguir editando
              tu informe, firmar y difuminar evidencias. Todo se guarda en
              IndexedDB local.
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
            <HardDrive className="h-3 w-3" />
            Almacenamiento Local
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print border-b border-[#39A900]/20 bg-[#E8F5E1]/70 px-4 py-1.5 text-[#1E5A00]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-medium">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#39A900]" />
          <span>
            Conectado · Datos protegidos exclusivamente en tu dispositivo
            (IndexedDB)
          </span>
        </div>
        <span className="hidden text-[11px] font-semibold text-[#2E8700] sm:inline">
          PWA Offline-First lista
        </span>
      </div>
    </div>
  );
}
