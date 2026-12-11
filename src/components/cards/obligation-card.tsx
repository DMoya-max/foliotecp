"use client";

import * as React from "react";
import { Lock, History, CheckCircle2, Ban } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AiAssistantButton } from "@/components/cards/ai-assistant-button";
import { EvidenceBlock } from "@/components/editor/evidence-block";
import type { Evidence, Obligation, ObligationResponse } from "@/types";

export const STANDARD_INACTIVITY_TEXT =
  "No aplica para el presente periodo de ejecución contractual; no se presentaron requerimientos asociados a esta obligación durante el mes reportado.";

interface ObligationCardProps {
  obligation: Obligation;
  response: ObligationResponse;
  previousResponse?: ObligationResponse;
  onChange: (next: ObligationResponse) => void;
}

export function ObligationCard({
  obligation,
  response,
  previousResponse,
  onChange,
}: ObligationCardProps) {
  const handleToggleExecuted = (checked: boolean) => {
    onChange({
      ...response,
      executed: checked,
    });
  };

  const handleActionsChange = (text: string, aiNormalized = false) => {
    onChange({
      ...response,
      actionsText: text,
      aiNormalized,
    });
  };

  const handleReusePrevious = () => {
    if (!previousResponse) return;
    onChange({
      ...response,
      executed: previousResponse.executed,
      actionsText: previousResponse.actionsText,
      aiNormalized: previousResponse.aiNormalized,
    });
  };

  const handleEvidencesChange = (evidences: Evidence[]) => {
    onChange({
      ...response,
      evidences,
    });
  };

  const isComplete = !response.executed || response.actionsText.trim().length >= 15;

  return (
    <Card
      className={
        response.executed
          ? "border-slate-200 transition-shadow hover:shadow-sm"
          : "border-slate-200 bg-slate-50/60"
      }
    >
      <CardHeader className="space-y-3 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#39A900] text-xs font-extrabold text-white">
              {obligation.order}
            </span>
            <span className="text-sm font-bold text-[#0F172A]">
              Obligación Contractual #{obligation.order}
            </span>
            {isComplete ? (
              <Badge variant="sena" className="text-[11px]">
                <CheckCircle2 className="h-3 w-3" />
                {response.executed ? "Diligenciada" : "No aplica"}
              </Badge>
            ) : (
              <Badge variant="warning" className="text-[11px]">
                Pendiente de acciones
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
            <Label
              htmlFor={`switch-ob-${obligation.id}`}
              className="text-xs font-semibold text-slate-700 cursor-pointer"
            >
              {response.executed ? "Ejecutada" : "No aplica"}
            </Label>
            <Switch
              id={`switch-ob-${obligation.id}`}
              checked={response.executed}
              onCheckedChange={handleToggleExecuted}
            />
          </div>
        </div>

        {/* Texto literal inmutable (Regla crítica SENA) */}
        <div
          className="rounded-xl border border-slate-200 bg-slate-100/80 p-3.5"
          aria-readonly="true"
        >
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            Texto literal del contrato (Inmutable · Solo lectura)
          </div>
          <p className="select-text text-sm leading-relaxed text-slate-800">
            {obligation.literal}
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {response.executed ? (
          <>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  htmlFor={`actions-${obligation.id}`}
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Acciones realizadas durante el periodo
                </Label>

                <div className="flex flex-wrap items-center gap-2">
                  {previousResponse && previousResponse.actionsText.trim() && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleReusePrevious}
                      title="Copiar la redacción utilizada en el informe del mes anterior"
                    >
                      <History className="h-3.5 w-3.5 text-slate-600" />
                      Reutilizar mes anterior
                    </Button>
                  )}

                  <AiAssistantButton
                    draftText={response.actionsText}
                    obligationOrder={obligation.order}
                    onNormalized={(normalized) =>
                      handleActionsChange(normalized, true)
                    }
                  />
                </div>
              </div>

              <Textarea
                id={`actions-${obligation.id}`}
                rows={4}
                placeholder="Describe en primera persona y tiempo pasado las actividades concretas ejecutadas para dar cumplimiento a esta obligación..."
                value={response.actionsText}
                onChange={(e) => handleActionsChange(e.target.value, false)}
              />

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {response.aiNormalized
                    ? "Redacción normalizada a estilo contractual (1ª persona / pasado)."
                    : "Tip: Escribe tus notas rápidas y usa el Asistente IA para formalizarlas."}
                </span>
                <span>{response.actionsText.trim().length} caracteres</span>
              </div>
            </div>

            <EvidenceBlock
              obligationId={obligation.id}
              obligationOrder={obligation.order}
              evidences={response.evidences}
              onChange={handleEvidencesChange}
            />
          </>
        ) : (
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            <Ban className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
            <div>
              <p className="font-semibold text-slate-800">
                Obligación marcada como &ldquo;No aplica&rdquo; en este periodo
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                En el informe oficial GCCON-F-087 V3 se insertará el texto
                estándar: <em>&ldquo;{STANDARD_INACTIVITY_TEXT}&rdquo;</em> y se
                omitirán anexos sin romper la numeración de las demás
                obligaciones.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
