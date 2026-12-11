"use client";

import * as React from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOffline } from "@/hooks/use-offline";

interface AiAssistantButtonProps {
  draftText: string;
  obligationOrder: number;
  disabled?: boolean;
  onNormalized: (normalizedText: string) => void;
}

function localOfflineNormalize(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";

  const rules: Array<[RegExp, string]> = [
    [/\bse realiz[oó]\b/gi, "Realicé"],
    [/\bse elabor[oó]\b/gi, "Elaboré"],
    [/\bse ejecut[oó]\b/gi, "Ejecuté"],
    [/\bse apoy[oó]\b/gi, "Apoyé"],
    [/\bse particip[oó]\b/gi, "Participé"],
    [/\bse revis[oó]\b/gi, "Revisé"],
    [/\bse gestion[oó]\b/gi, "Gestioné"],
    [/\bse entreg[oó]\b/gi, "Entregué"],
    [/\bhice\b/gi, "Ejecuté"],
  ];

  let text = cleaned;
  for (const [pattern, replacement] of rules) {
    text = text.replace(pattern, replacement);
  }
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) text += ".";
  return text;
}

export function AiAssistantButton({
  draftText,
  obligationOrder,
  disabled = false,
  onNormalized,
}: AiAssistantButtonProps) {
  const { isOffline } = useOffline();
  const [loading, setLoading] = React.useState(false);

  const handleNormalize = async () => {
    if (!draftText.trim()) return;
    setLoading(true);
    try {
      if (isOffline) {
        onNormalized(localOfflineNormalize(draftText));
        return;
      }

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "normalize",
          draftText,
          obligationOrder,
        }),
      });

      if (!res.ok) {
        onNormalized(localOfflineNormalize(draftText));
        return;
      }

      const data = (await res.json()) as { normalizedText?: string };
      if (data.normalizedText) {
        onNormalized(data.normalizedText);
      }
    } catch {
      onNormalized(localOfflineNormalize(draftText));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled || loading || draftText.trim().length < 5}
      onClick={handleNormalize}
      className="border-[#39A900]/40 text-[#2E8700] hover:bg-[#E8F5E1]"
      title="Normalizar borrador a primera persona y tiempo pasado (nunca altera la obligación literal)"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Sparkles className="h-3.5 w-3.5" />
      )}
      Asistente IA (1ª persona)
    </Button>
  );
}
