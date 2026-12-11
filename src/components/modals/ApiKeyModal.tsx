"use client";

import * as React from "react";
import {
  Sparkles,
  ExternalLink,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Trash2,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { validateGeminiApiKey } from "@/lib/gemini";

export interface ApiKeyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentApiKey: string | null;
  onSaveApiKey: (apiKey: string | null) => Promise<unknown>;
}

const AI_STUDIO_URL = "https://aistudio.google.com/apikey";

function ApiKeyModalBody({
  onOpenChange,
  currentApiKey,
  onSaveApiKey,
}: Omit<ApiKeyModalProps, "open">) {
  const [draftKey, setDraftKey] = React.useState(currentApiKey ?? "");
  const [showKey, setShowKey] = React.useState(false);
  const [isValidating, setIsValidating] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const handleValidateAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmed = draftKey.trim();
    if (!trimmed) {
      setErrorMsg(
        "Pega tu API Key de Google AI Studio o continúa manualmente sin IA."
      );
      return;
    }

    setIsValidating(true);
    try {
      const check = await validateGeminiApiKey(trimmed);
      if (!check.valid) {
        setErrorMsg(
          check.error || "No se pudo validar la llave con Gemini 2.5 Flash."
        );
        return;
      }

      await onSaveApiKey(trimmed);
      setSuccessMsg(
        "API Key verificada con Gemini 2.5 Flash y guardada en tu navegador."
      );
      setTimeout(() => {
        onOpenChange(false);
      }, 650);
    } finally {
      setIsValidating(false);
    }
  };

  const handleRemoveKey = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    await onSaveApiKey(null);
    setDraftKey("");
    setSuccessMsg("API Key eliminada de IndexedDB local.");
  };

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#7C3AED]" />
            Asistente IA Gratuito (Google AI Studio)
          </DialogTitle>
          <Badge
            variant={currentApiKey ? "sena" : "outline"}
            className="font-mono text-[10px]"
          >
            {currentApiKey ? "Gemini 3.5 Flash Lite Activo" : "Opcional (BYOK)"}
          </Badge>
        </div>
        <DialogDescription>
          Conecta tu propia llave gratuita de Google AI Studio para redactar
          acciones, describir evidencias visuales y auditar tu informe antes de
          exportar. Si prefieres trabajar manualmente, puedes cerrar esta
          ventana sin problemas.
        </DialogDescription>
      </DialogHeader>

      {/* Guía en 3 pasos */}
      <ol className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4 text-xs text-slate-700">
        <li className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 font-mono text-[11px] font-bold text-violet-700">
            1
          </span>
          <div className="flex-1">
            <p className="font-semibold text-slate-900">
              Abre Google AI Studio con tu cuenta de Google
            </p>
            <a
              href={AI_STUDIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-semibold text-[#7C3AED] hover:underline"
            >
              Ir a aistudio.google.com/apikey
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </li>

        <li className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 font-mono text-[11px] font-bold text-violet-700">
            2
          </span>
          <div>
            <p className="font-semibold text-slate-900">
              Crea y copia tu API Key gratuita
            </p>
            <p className="text-slate-500">
              Pulsa <strong>&ldquo;Create API Key&rdquo;</strong> (no requiere
              tarjeta para el nivel gratuito de{" "}
              <code className="font-mono text-[11px]">gemini-3.5-flash-lite</code>).
            </p>
          </div>
        </li>

        <li className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 font-mono text-[11px] font-bold text-violet-700">
            3
          </span>
          <div>
            <p className="font-semibold text-slate-900">
              Pégala aquí para validarla y guardarla localmente
            </p>
            <p className="text-slate-500">
              FolioTec la almacena únicamente en el navegador (IndexedDB).
            </p>
          </div>
        </li>
      </ol>

      <form onSubmit={handleValidateAndSave} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="gemini-api-key-input"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <KeyRound className="h-3.5 w-3.5 text-slate-500" />
            Tu Gemini API Key
          </label>
          <div className="relative flex items-center">
            <Input
              id="gemini-api-key-input"
              type={showKey ? "text" : "password"}
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              className="pr-10 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? "Ocultar API Key" : "Mostrar API Key"}
              className="absolute right-2.5 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showKey ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#39A900]" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex items-center gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2 text-[11px] text-emerald-900">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#39A900]" />
          <span>
            <strong>Ley 1581 de 2012:</strong> La auditoría IA excluye tu cédula,
            firma e imágenes pesadas; las consultas salen directo desde tu
            navegador.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            {currentApiKey && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRemoveKey}
                disabled={isValidating}
                className="text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar llave
              </Button>
            )}
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isValidating}
            >
              Continuar sin IA
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isValidating}
              className="bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
            >
              {isValidating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isValidating ? "Validando..." : "Validar y Guardar"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}

export function ApiKeyModal({
  open,
  onOpenChange,
  currentApiKey,
  onSaveApiKey,
}: ApiKeyModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open && (
          <ApiKeyModalBody
            key={currentApiKey ?? "empty"}
            onOpenChange={onOpenChange}
            currentApiKey={currentApiKey}
            onSaveApiKey={onSaveApiKey}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
