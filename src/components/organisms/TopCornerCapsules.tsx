"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles } from "lucide-react";
import { SignaturePreviewBadge } from "@/components/molecules";
import { InstallPwaButton } from "@/components/pwa/InstallPwaButton";
import { cn } from "@/components/ui/cn";

export interface TopCornerCapsulesProps {
  brandHref?: string;
  contractorName: string;
  contractLabel: string;
  signatureUrl: string | null;
  showHomeButton?: boolean;
  hasGeminiKey?: boolean;
  onOpenAiConfig?: () => void;
}

export function TopCornerCapsules({
  brandHref = "/app/paso-1",
  contractorName,
  contractLabel,
  signatureUrl,
  showHomeButton,
  hasGeminiKey = false,
  onOpenAiConfig,
}: TopCornerCapsulesProps) {
  const pathname = usePathname();
  const shouldShowHome =
    showHomeButton !== undefined ? showHomeButton : pathname !== "/";
  return (
    <header className="no-print pointer-events-none fixed top-3 left-1/2 z-50 flex w-[96%] max-w-[1720px] -translate-x-1/2 items-center justify-between gap-2 sm:top-5 sm:w-[95%] sm:gap-4">
      {/* Cápsula Esquina Superior Izquierda: Identidad FolioTec */}
      <Link
        href={brandHref}
        className="pointer-events-auto inline-flex h-[44px] shrink-0 items-center gap-2 rounded-full border border-white bg-white/95 px-3 py-2 ring-1 ring-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.06)] backdrop-blur-xl transition-all hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] focus:outline-none sm:h-[52px] sm:gap-2.5 sm:pl-3.5 sm:pr-5"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-foliotec.png"
          alt="Logo FolioTec"
          className="h-7 w-7 object-contain sm:h-8 sm:w-8"
        />
        <span className="text-sm font-bold tracking-tight text-slate-900">
          FolioTec
        </span>
      </Link>

      {/* Cápsula Esquina Superior Derecha: Instalar PWA, IA BYOK, Contratista, Firma y Botón Hogar */}
      <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 sm:gap-2.5">
        {pathname !== "/" && <InstallPwaButton variant="navbar" />}
        {onOpenAiConfig && (
          <button
            type="button"
            onClick={onOpenAiConfig}
            title="Configurar API Key gratuita de Google AI Studio (Gemini 2.5 Flash)"
            className={cn(
              "inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold shadow-[0_6px_18px_rgba(15,23,42,0.06)] backdrop-blur-xl transition-all hover:shadow-[0_8px_22px_rgba(124,58,237,0.16)] cursor-pointer sm:h-[42px] sm:px-3.5",
              hasGeminiKey
                ? "border-violet-200 bg-violet-50/95 text-violet-700"
                : "border-white bg-white/95 text-slate-600 ring-1 ring-slate-200/90 hover:text-violet-700"
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span className="hidden md:inline">
              {hasGeminiKey ? "Gemini 2.5" : "IA Gratis"}
            </span>
          </button>
        )}

        <div
          className={cn(
            "inline-flex h-[44px] min-w-0 items-center gap-2 rounded-full border border-white bg-white/95 py-1.5 pl-2.5 ring-1 ring-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.06)] backdrop-blur-xl transition-all hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] sm:h-[52px] sm:gap-3.5 sm:py-2 sm:pl-5",
            shouldShowHome ? "pr-1.5 sm:pr-2.5" : "pr-2.5 sm:pr-3.5"
          )}
        >
          <div className="hidden max-w-[140px] text-right sm:block md:max-w-[200px]">
            <p className="truncate text-xs font-bold leading-tight text-slate-900">
              {contractorName}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] leading-tight text-slate-500">
              {contractLabel}
            </p>
          </div>

          <SignaturePreviewBadge signatureUrl={signatureUrl} />

          {shouldShowHome && (
            <Link
              href="/"
              aria-label="Ir al Inicio"
              title="Ir al Inicio"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#39A900] text-white shadow-xs transition-all hover:bg-[#2E8700] active:scale-95 sm:h-9 sm:w-9"
            >
              <Home className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
