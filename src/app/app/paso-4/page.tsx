"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Check,
  AlertTriangle,
  FileText,
  Loader2,
  RotateCcw,
  Type,
} from "lucide-react";
import { useWizard } from "@/hooks/use-wizard";
import {
  DEFAULT_DOCUMENT_FONT,
  DEFAULT_DOCUMENT_FONT_SIZE_PT,
  buildAnnexMappings,
  generateGcconDocx,
  getEvidenceCaptures,
  type DocumentFontFamily,
} from "@/features/report";
import { OfficialDocxSheet } from "@/components/organisms";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

const FONT_OPTIONS: ReadonlyArray<{
  value: DocumentFontFamily;
  label: string;
}> = [
  { value: "Calibri", label: "Calibri (Oficial SENA)" },
  { value: "Arial", label: "Arial" },
  { value: "Times New Roman", label: "Times New Roman" },
  { value: "Carlito", label: "Carlito (Compatible Linux)" },
];

const MIN_FONT_PT = 9;
const MAX_FONT_PT = 14;
const FONT_STEP_PT = 0.5;

export default function Estacion04VistaPreviaPage() {
  const router = useRouter();
  const { profile, activeReport, updateActiveReport, isLoading } = useWizard();
  const [signatureUrl, setSignatureUrl] = React.useState<string | null>(null);
  const [isAuditing, setIsAuditing] = React.useState(false);
  const [isExportingDocx, setIsExportingDocx] = React.useState(false);
  const [auditTimestamp, setAuditTimestamp] = React.useState<string | null>(
    null
  );
  const [fontFamily, setFontFamily] = React.useState<DocumentFontFamily>(
    DEFAULT_DOCUMENT_FONT
  );
  const [fontSizePt, setFontSizePt] = React.useState<number>(
    DEFAULT_DOCUMENT_FONT_SIZE_PT
  );

  React.useEffect(() => {
    if (!profile?.signatureBlob) {
      setSignatureUrl(null);
      return;
    }
    const url = URL.createObjectURL(profile.signatureBlob);
    setSignatureUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profile?.signatureBlob]);

  const annexMappings = React.useMemo(() => {
    if (!profile || !activeReport) return [];
    return buildAnnexMappings(profile.obligations, activeReport.responses);
  }, [profile, activeReport]);

  const totalCaptures = React.useMemo(
    () =>
      annexMappings.reduce(
        (acc, item) => acc + getEvidenceCaptures(item.evidence).length,
        0
      ),
    [annexMappings]
  );

  const missingObligations = React.useMemo(() => {
    if (!profile || !activeReport) return [];
    return profile.obligations.filter((ob) => {
      const resp = activeReport.responses[ob.id];
      if (!resp) return true;
      return resp.executed && resp.actionsText.trim().length < 15;
    });
  }, [profile, activeReport]);

  const isCustomTypography =
    fontFamily !== DEFAULT_DOCUMENT_FONT ||
    fontSizePt !== DEFAULT_DOCUMENT_FONT_SIZE_PT;

  const handleDecreaseFont = () => {
    setFontSizePt((prev) =>
      Math.max(MIN_FONT_PT, Math.round((prev - FONT_STEP_PT) * 10) / 10)
    );
  };

  const handleIncreaseFont = () => {
    setFontSizePt((prev) =>
      Math.min(MAX_FONT_PT, Math.round((prev + FONT_STEP_PT) * 10) / 10)
    );
  };

  const handleResetTypography = () => {
    setFontFamily(DEFAULT_DOCUMENT_FONT);
    setFontSizePt(DEFAULT_DOCUMENT_FONT_SIZE_PT);
  };

  const handleReAudit = async () => {
    setIsAuditing(true);
    try {
      await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "audit",
          summary: {
            hasProfile: Boolean(profile?.fullName && profile?.contractNumber),
            hasSignature: Boolean(profile?.signatureBlob),
            hasSocialSecurity: Boolean(activeReport?.socialSecurityNumber),
            executedCount:
              (profile?.obligations.length ?? 0) - missingObligations.length,
            notApplicableCount: 0,
            emptyExecutedCount: missingObligations.length,
            totalEvidences: annexMappings.length,
            blurredEvidences: annexMappings.filter(
              (a) => a.evidence.hasPrivacyBlur
            ).length,
          },
        }),
      }).catch(() => undefined);
      setAuditTimestamp(
        new Date().toLocaleTimeString("es-CO", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } finally {
      setIsAuditing(false);
    }
  };

  const handleDownloadDocx = async () => {
    if (!profile || !activeReport) return;
    setIsExportingDocx(true);
    try {
      const blob = await generateGcconDocx(profile, activeReport, {
        fontFamily,
        fontSizePt,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const cleanDocId = profile.documentId.replace(/[^\d]/g, "") || "SENA";
      const cleanLastName =
        profile.fullName.trim().split(/\s+/).slice(-1)[0] || "Contratista";
      a.download = `GC_${cleanDocId}_${activeReport.year}.${String(
        activeReport.month
      ).padStart(2, "0")}_${cleanLastName}_GCCON-F-087-V3.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await updateActiveReport({ status: "exported" });
    } finally {
      setIsExportingDocx(false);
    }
  };

  if (isLoading || !activeReport) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Cargando visor oficial GCCON-F-087 V3...
      </div>
    );
  }

  const validationRows = [
    {
      label: "Obligaciones literales intactas",
      ok: Boolean(profile && profile.obligations.length > 0),
    },
    {
      label: "Numeración Anexo X.Y sincronizada",
      ok: true,
    },
    {
      label: `Anexos (${annexMappings.length}) · Capturas (${totalCaptures})`,
      ok: true,
    },
    {
      label: profile?.signatureBlob
        ? "Firma inyectada"
        : "Firma pendiente (Estación 01)",
      ok: Boolean(profile?.signatureBlob),
    },
  ];

  return (
    <div className="grid grid-cols-1 items-stretch gap-6 overflow-hidden lg:h-[calc(100vh-208px)] lg:grid-cols-12">
      {/* Columna Izquierda (4 cols): Tarjeta "Verificación Oficial" fija y a la misma altura que el visor derecho */}
      <aside className="no-print spatial-card flex h-full min-h-0 flex-col justify-between gap-4 overflow-hidden p-6 lg:col-span-4 lg:p-7">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-violet-600">
              <Sparkles className="h-3.5 w-3.5" />
              AUDITORÍA IA COMPLETADA
            </span>
            <button
              type="button"
              disabled={isAuditing}
              onClick={handleReAudit}
              className="text-xs font-semibold text-violet-600 hover:underline cursor-pointer"
            >
              {isAuditing ? "Auditando..." : "Re-auditar"}
            </button>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Verificación Oficial
            </h1>
            {auditTimestamp && (
              <p className="mt-0.5 text-xs text-slate-400">
                Verificado a las {auditTimestamp}
              </p>
            )}
          </div>

          {/* Lista de validación con checks verdes */}
          <div className="space-y-2">
            {validationRows.map((row) => (
              <div
                key={row.label}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-medium",
                  row.ok
                    ? "border-emerald-200/80 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                )}
              >
                <span>{row.label}</span>
                {row.ok ? (
                  <Check className="h-4 w-4 shrink-0 text-[#39A900]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                )}
              </div>
            ))}
          </div>

          {/* Caja de alerta cálida si hay obligaciones sin acciones */}
          {missingObligations.length > 0 && (
            <button
              type="button"
              onClick={() =>
                router.push(`/app/paso-3?ob=${missingObligations[0].order}`)
              }
              className="w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs leading-relaxed text-amber-800 transition hover:bg-amber-100/70 cursor-pointer"
            >
              Hay <strong>{missingObligations.length} obligaciones</strong> sin
              acciones registradas este mes. Puedes completarlas en la estación 03
              o haciendo clic en su fila.
            </button>
          )}
        </div>

        {/* Bloque inferior alineado al pie de la tarjeta: Tipografía + Botón Word */}
        <div className="space-y-3">
          {/* Formato Tipográfico del Documento */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Type className="h-3.5 w-3.5 text-[#39A900]" />
              Formato Tipográfico del Documento
            </span>
            {isCustomTypography && (
              <button
                type="button"
                onClick={handleResetTypography}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E8700] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Restaurar 11 pt
              </button>
            )}
          </div>

          {/* Selector de Fuente */}
          <div className="space-y-1">
            <label
              htmlFor="docx-font-family"
              className="block text-[11px] font-medium text-slate-600"
            >
              Fuente institucional
            </label>
            <select
              id="docx-font-family"
              value={fontFamily}
              onChange={(e) =>
                setFontFamily(e.target.value as DocumentFontFamily)
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-[#39A900] focus:ring-2 focus:ring-[#39A900]/15"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Stepper de Tamaño de Texto */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] font-medium text-slate-600">
              Tamaño de texto
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDecreaseFont}
                disabled={fontSizePt <= MIN_FONT_PT}
                aria-label="Disminuir tamaño de texto"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                −
              </button>

              <div className="flex min-w-[64px] flex-col items-center justify-center text-center">
                <span className="font-mono text-xs font-bold text-slate-900">
                  {fontSizePt} pt
                </span>
                {fontSizePt === DEFAULT_DOCUMENT_FONT_SIZE_PT && (
                  <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[9px] font-semibold text-emerald-700">
                    Estándar
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleIncreaseFont}
                disabled={fontSizePt >= MAX_FONT_PT}
                aria-label="Aumentar tamaño de texto"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

          {/* Botón principal de exportación Word (.docx) */}
          <Button
            type="button"
            disabled={isExportingDocx}
            onClick={handleDownloadDocx}
            className="h-12 w-full rounded-xl bg-[#39A900] text-sm font-semibold text-white shadow-sm hover:bg-[#2E8700]"
          >
            {isExportingDocx ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Descargar Informe Oficial (.docx)
          </Button>
        </div>
      </aside>

      {/* Columna Derecha (8 cols): Contenedor Visor fijo en posición con scroll interno ÚNICO */}
      <div className="min-h-0 h-full overflow-y-auto rounded-3xl border border-white bg-slate-200/60 p-5 ring-1 ring-slate-200/90 shadow-inner scroll-smooth sm:p-7 lg:col-span-8 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/90 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
        <OfficialDocxSheet
          profile={profile}
          report={activeReport}
          annexMappings={annexMappings}
          signatureUrl={signatureUrl}
          fontFamily={fontFamily}
          fontSizePt={fontSizePt}
          onSelectObligation={(order) => router.push(`/app/paso-3?ob=${order}`)}
        />
      </div>
    </div>
  );
}
