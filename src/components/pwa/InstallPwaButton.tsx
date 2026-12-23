"use client";

import * as React from "react";
import { Download, Share, PlusSquare, MoreVertical, Smartphone } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

// Preserva el evento entre navegaciones de cliente en Next.js
let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;

export interface InstallPwaButtonProps {
  variant?: "hero" | "navbar";
  className?: string;
}

const noopSubscribe = () => () => {};

function subscribeStandalone(callback: () => void) {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener?.("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    mediaQuery.removeEventListener?.("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function getStandaloneSnapshot() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

export function InstallPwaButton({
  variant = "hero",
  className,
}: InstallPwaButtonProps) {
  const mounted = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const isStandaloneFromEnv = React.useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );
  const isIos = React.useSyncExternalStore(
    noopSubscribe,
    () => /iphone|ipad|ipod/i.test(window.navigator.userAgent),
    () => false
  );

  const [installedNow, setInstalledNow] = React.useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(() => cachedDeferredPrompt);
  const [isPrompting, setIsPrompting] = React.useState(false);
  const [guideOpen, setGuideOpen] = React.useState(false);

  const isStandalone = isStandaloneFromEnv || installedNow;

  React.useEffect(() => {
    if (isStandalone) return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      cachedDeferredPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      setInstalledNow(true);
      setGuideOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [isStandalone]);

  if (!mounted || isStandalone) {
    return null;
  }

  const handleClick = async () => {
    if (deferredPrompt) {
      setIsPrompting(true);
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        cachedDeferredPrompt = null;
        setDeferredPrompt(null);
        if (choice.outcome === "accepted") {
          setInstalledNow(true);
        }
      } catch {
        setGuideOpen(true);
      } finally {
        setIsPrompting(false);
      }
      return;
    }

    setGuideOpen(true);
  };

  return (
    <>
      {variant === "hero" ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={isPrompting}
          aria-label="Instalar aplicación FolioTec"
          className={cn(
            "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 cursor-pointer sm:w-auto",
            className
          )}
        >
          <Download className="h-4 w-4 text-[#39A900]" />
          <span>{isPrompting ? "Instalando..." : "Instalar App"}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={isPrompting}
          title="Instalar FolioTec como aplicación"
          aria-label="Instalar aplicación FolioTec"
          className={cn(
            "inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-[#39A900]/30 bg-[#39A900]/10 px-3 py-1.5 text-xs font-semibold text-[#2E8600] shadow-[0_6px_18px_rgba(15,23,42,0.05)] backdrop-blur-xl transition-all hover:bg-[#39A900]/15 active:scale-[0.98] disabled:opacity-60 cursor-pointer sm:h-[42px]",
            className
          )}
        >
          <Download className="h-3.5 w-3.5 text-[#39A900]" />
          <span className="hidden sm:inline">
            {isPrompting ? "Instalando..." : "Instalar"}
          </span>
        </button>
      )}

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#39A900]" />
              Instalar FolioTec en tu dispositivo
            </DialogTitle>
            <DialogDescription>
              Úsala como aplicación independiente, más rápida y 100% offline.
            </DialogDescription>
          </DialogHeader>

          {isIos ? (
            <ol className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-mono text-[11px] font-bold text-[#2E8700]">
                  1
                </span>
                <p className="leading-relaxed">
                  Toca el ícono{" "}
                  <strong className="inline-flex items-center gap-1 text-slate-900">
                    <Share className="inline h-3.5 w-3.5 text-[#39A900]" />
                    Compartir
                  </strong>{" "}
                  en la barra del navegador Safari.
                </p>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-mono text-[11px] font-bold text-[#2E8700]">
                  2
                </span>
                <p className="leading-relaxed">
                  Selecciona{" "}
                  <strong className="inline-flex items-center gap-1 text-slate-900">
                    <PlusSquare className="inline h-3.5 w-3.5 text-[#39A900]" />
                    «Añadir a pantalla de inicio»
                  </strong>
                  .
                </p>
              </li>
            </ol>
          ) : (
            <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4 text-xs text-slate-700">
              <p className="leading-relaxed">
                Tu navegador aún no habilitó el cuadro automático de instalación.
                Puedes instalar <strong>FolioTec</strong> manualmente en dos
                segundos:
              </p>
              <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                <MoreVertical className="h-4 w-4 shrink-0 text-[#39A900]" />
                Menú ⋮ &gt; Instalar FolioTec (o el ícono de instalación en la
                barra de direcciones).
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => setGuideOpen(false)}
              className="rounded-xl bg-[#39A900] text-white hover:bg-[#2E8700]"
            >
              Entendido
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
