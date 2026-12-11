"use client";

import * as React from "react";
import {
  DEFAULT_DOCUMENT_FONT,
  DEFAULT_DOCUMENT_FONT_SIZE_PT,
  formatActionBullets,
  formatSpanishDateLong,
  formatSpanishDayMonth,
  getEvidenceCaptures,
  getSpanishMonthName,
  INACTIVITY_STANDARD_TEXT,
  type DocumentFontFamily,
} from "@/features/report";
import { useBlobUrl } from "@/hooks/use-blob-url";
import { cn } from "@/components/ui/cn";
import type {
  AnnexMapping,
  InformationClassification,
  MonthlyReport,
  UserProfile,
} from "@/types";

export interface OfficialDocxSheetProps {
  profile: UserProfile | null;
  report: MonthlyReport;
  annexMappings: AnnexMapping[];
  signatureUrl: string | null;
  fontFamily?: DocumentFontFamily;
  fontSizePt?: number;
  className?: string;
  onSelectObligation?: (order: number) => void;
  onChangeClassification?: (value: InformationClassification) => void;
}

function SheetCaptureImage({ blob, alt }: { blob: Blob; alt: string }) {
  const url = useBlobUrl(blob);

  if (!url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      className="mx-auto max-h-[360px] w-full rounded border border-slate-200 bg-white object-contain"
    />
  );
}

export function OfficialDocxSheet({
  profile,
  report,
  annexMappings,
  signatureUrl,
  fontFamily = DEFAULT_DOCUMENT_FONT,
  fontSizePt = DEFAULT_DOCUMENT_FONT_SIZE_PT,
  className,
  onSelectObligation,
  onChangeClassification,
}: OfficialDocxSheetProps) {
  const clasificacion: InformationClassification =
    report.clasificacionInformacion ?? "PUBLICA";
  const city = profile?.city?.trim() || "__________";
  const issuePlace = profile?.documentIssuePlace?.trim() || "__________";
  const contractYear = profile?.contractYear || report.year;
  const contractNumber = profile?.contractNumber?.trim() || "__________";
  const fullName = profile?.fullName?.trim() || "__________";
  const documentId = profile?.documentId?.trim() || "__________";
  const supervisorName = profile?.supervisorName?.trim() || "__________";
  const supervisorRole = profile?.supervisorRole?.trim() || "__________";
  const trainingCenter = profile?.trainingCenter?.trim() || "__________";

  const generationDateText = formatSpanishDateLong(report.periodEnd);
  const periodStartText = formatSpanishDayMonth(report.periodStart);
  const periodEndText = formatSpanishDateLong(report.periodEnd);
  const paymentTerms =
    profile?.paymentTermsText?.trim() ||
    (report.monthlyValue?.trim()
      ? `Se fija como valor mensual del periodo la suma de ${report.monthlyValue.trim()}, pagadero previa presentación del informe mensual de ejecución contractual.`
      : "__________");
  const contractTerm = profile?.contractTermText?.trim() || "__________";
  const contractObject = profile?.contractObject?.trim() || "__________";
  const planillaOperator = report.socialSecurityOperator?.trim() || "Pago Simple";
  const planillaMonth = getSpanishMonthName(report.month);

  const travelRowsData =
    report.hasTravels && report.travels.length > 0
      ? report.travels.map((tr, i) => ({
          item: String(i + 1),
          orderNumber: tr.orderNumber || "N/A",
          destination: tr.destination || "N/A",
          startDate: tr.startDate || "N/A",
          endDate: tr.endDate || "N/A",
        }))
      : [
          {
            item: "1",
            orderNumber: "N/A",
            destination: "N/A",
            startDate: "N/A",
            endDate: "N/A",
          },
          {
            item: "2",
            orderNumber: "N/A",
            destination: "N/A",
            startDate: "N/A",
            endDate: "N/A",
          },
        ];

  return (
    <section
      style={{
        fontFamily: `"${fontFamily}", Carlito, sans-serif`,
        fontSize: `${fontSizePt}pt`,
      }}
      className={cn(
        "mx-auto w-full max-w-[816px] overflow-x-auto break-words rounded-xl border border-slate-200/80 bg-white p-4 leading-relaxed text-slate-900 shadow-[0_12px_36px_rgba(15,23,42,0.08)] sm:p-7 lg:p-10 print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:p-0 print:shadow-none",
        className
      )}
    >
      {/* Encabezado de página: Logo oficial SENA centrado */}
      <div className="mb-4 flex flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/sena-logo.png"
          alt="Logo SENA"
          className="h-14 w-auto object-contain"
        />
      </div>

      {/* A. Tabla Superior de Clasificación de la Información (6 columnas) */}
      <div className="overflow-x-auto border border-slate-900">
        <table className="w-full min-w-[440px] border-collapse text-center text-[0.92em]">
          <thead>
            <tr className="bg-black text-white">
              <th
                colSpan={6}
                className="border-b border-slate-900 px-3 py-1.5 font-bold uppercase tracking-wide"
              >
                CLASIFICACIÓN DE LA INFORMACIÓN
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                onClick={() => onChangeClassification?.("PUBLICA")}
                title="Marcar como Pública"
                className={cn(
                  "w-[22%] border-r border-slate-900 px-2 py-1.5 transition-colors",
                  onChangeClassification &&
                    "cursor-pointer hover:bg-emerald-50/70",
                  clasificacion === "PUBLICA" && "bg-emerald-50/40"
                )}
              >
                Pública
              </td>
              <td
                onClick={() => onChangeClassification?.("PUBLICA")}
                title="Marcar como Pública"
                className={cn(
                  "w-[8%] border-r border-slate-900 px-2 py-1.5 font-bold transition-colors",
                  onChangeClassification &&
                    "cursor-pointer hover:bg-emerald-50/70",
                  clasificacion === "PUBLICA" && "bg-emerald-50/40"
                )}
              >
                {clasificacion === "PUBLICA" ? "x" : ""}
              </td>
              <td
                onClick={() => onChangeClassification?.("PUBLICA_CLASIFICADA")}
                title="Marcar como Pública Clasificada"
                className={cn(
                  "w-[27%] border-r border-slate-900 px-2 py-1.5 transition-colors",
                  onChangeClassification &&
                    "cursor-pointer hover:bg-emerald-50/70",
                  clasificacion === "PUBLICA_CLASIFICADA" && "bg-emerald-50/40"
                )}
              >
                Pública Clasificada
              </td>
              <td
                onClick={() => onChangeClassification?.("PUBLICA_CLASIFICADA")}
                title="Marcar como Pública Clasificada"
                className={cn(
                  "w-[8%] border-r border-slate-900 px-2 py-1.5 font-bold transition-colors",
                  onChangeClassification &&
                    "cursor-pointer hover:bg-emerald-50/70",
                  clasificacion === "PUBLICA_CLASIFICADA" && "bg-emerald-50/40"
                )}
              >
                {clasificacion === "PUBLICA_CLASIFICADA" ? "x" : ""}
              </td>
              <td
                onClick={() => onChangeClassification?.("PUBLICA_RESERVADA")}
                title="Marcar como Pública Reservada"
                className={cn(
                  "w-[27%] border-r border-slate-900 px-2 py-1.5 transition-colors",
                  onChangeClassification &&
                    "cursor-pointer hover:bg-emerald-50/70",
                  clasificacion === "PUBLICA_RESERVADA" && "bg-emerald-50/40"
                )}
              >
                Pública Reservada
              </td>
              <td
                onClick={() => onChangeClassification?.("PUBLICA_RESERVADA")}
                title="Marcar como Pública Reservada"
                className={cn(
                  "w-[8%] px-2 py-1.5 font-bold transition-colors",
                  onChangeClassification &&
                    "cursor-pointer hover:bg-emerald-50/70",
                  clasificacion === "PUBLICA_RESERVADA" && "bg-emerald-50/40"
                )}
              >
                {clasificacion === "PUBLICA_RESERVADA" ? "x" : ""}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* B. Título y Oficio de Remisión al Supervisor */}
      <div className="mt-5 space-y-4">
        <h2 className="text-center text-[1.12em] font-bold uppercase tracking-tight text-slate-950">
          INFORME MENSUAL EJECUCIÓN CONTRACTUAL
        </h2>

        <p className="text-right text-slate-800">
          {city}, {generationDateText}
        </p>

        <div className="space-y-0.5 text-slate-800">
          <p>Señor(a)</p>
          <p className="font-bold text-slate-950">{supervisorName}</p>
          <p>
            Supervisor(a) contrato nro.{" "}
            <strong className="font-bold">{contractNumber}</strong>
          </p>
          <p>{supervisorRole}</p>
          <p>{trainingCenter}</p>
          <p>{city}</p>
        </div>

        <div className="space-y-1 pl-0 sm:pl-16 lg:pl-24">
          <p>
            <strong>Asunto:</strong> Informe mensual de ejecución contractual
            del {periodStartText} al {periodEndText}
          </p>
          <p>
            <strong>Referencia:</strong> {contractNumber} del año {contractYear}
          </p>
        </div>

        <p className="text-justify text-slate-800">
          {fullName.toUpperCase()}, identificado con la cédula de ciudadanía
          nro. {documentId} de {issuePlace}, en mi calidad de contratista del
          SENA, en cumplimiento del Contrato de Prestación de Servicios de la
          referencia, a continuación, presento el Informe de actividades
          realizadas en el mes objeto de cobro.
        </p>

        <div className="space-y-2 text-justify text-slate-800">
          <p>
            <strong>Valor y forma de Pago:</strong> {paymentTerms}
          </p>
          <p>
            <strong>Plazo:</strong> {contractTerm}
          </p>
          <p>
            <strong>Objeto:</strong> {contractObject}
          </p>
        </div>
      </div>

      {/* C. Tabla 1: Ejecución mensual de actividades (4 columnas) */}
      <div className="mt-5">
        <p className="mb-2 font-bold text-slate-950">
          Ejecución mensual de actividades
        </p>

        <div className="overflow-x-auto border border-slate-900">
          <table className="w-full min-w-[540px] border-collapse text-left text-[0.92em]">
            <thead>
              <tr className="border-b border-slate-900 bg-slate-50 text-center text-slate-950">
                <th className="w-10 border-r border-slate-900 px-2 py-2 font-bold">
                  Nro.
                </th>
                <th className="w-[28%] border-r border-slate-900 px-2.5 py-2 font-bold">
                  Obligaciones
                </th>
                <th className="w-[43%] border-r border-slate-900 px-2.5 py-2 font-bold">
                  Acciones realizadas
                </th>
                <th className="px-2.5 py-2 font-bold">Evidencias</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {profile?.obligations.map((ob) => {
                const resp = report.responses[ob.id];
                const executed = resp?.executed ?? true;
                const obAnnexes = annexMappings.filter(
                  (a) => a.obligationId === ob.id
                );
                const isMissing =
                  executed && (resp?.actionsText.trim().length ?? 0) < 15;
                const bulletLines = executed
                  ? formatActionBullets(resp?.actionsText ?? "")
                  : [INACTIVITY_STANDARD_TEXT];

                return (
                  <tr
                    key={ob.id}
                    onClick={() => onSelectObligation?.(ob.order)}
                    className={cn(
                      "align-top transition-colors",
                      onSelectObligation && "cursor-pointer hover:bg-slate-50",
                      isMissing && "bg-amber-50/40"
                    )}
                    title="Clic para editar esta obligación en Estación 03"
                  >
                    <td className="border-r border-slate-900 px-2 py-2 text-center font-medium text-slate-900">
                      {ob.order}
                    </td>
                    <td className="border-r border-slate-900 px-2.5 py-2 text-justify leading-snug text-slate-800">
                      {ob.literal}
                    </td>
                    <td className="border-r border-slate-900 px-2.5 py-2 text-justify leading-snug text-slate-900">
                      {isMissing ? (
                        <span className="font-medium text-amber-700">
                          Pendiente por diligenciar (clic para completar)
                        </span>
                      ) : (
                        <div className="space-y-1">
                          {bulletLines.map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-2.5 py-2 leading-snug text-slate-800">
                      {!executed ? (
                        <span>No aplica.</span>
                      ) : obAnnexes.length > 0 ? (
                        <div className="space-y-2">
                          {obAnnexes.map((a) => (
                            <div key={a.evidence.id}>
                              <p className="font-bold text-slate-950">
                                {a.annexCode}
                              </p>
                              {a.evidence.label && (
                                <p className="text-slate-700">
                                  {a.evidence.label}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span>No aplica.</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* D. Bloque y Tabla 2: Desplazamientos (5 columnas) */}
      <div className="mt-6 space-y-3 text-justify text-slate-800">
        <p>
          A continuación, relaciono los desplazamientos que realicé previo a la
          presentación de este informe. Una vez finalizado cada desplazamiento
          presenté al ordenador del gasto el informe en el Formato para
          legalización del desplazamiento, en el que se describieron las
          actividades desarrolladas y los resultados. Cada informe de
          legalización cuenta con el visto bueno del supervisor.
        </p>
        <p>
          Se lista a continuación el soporte de la legalización de los
          desplazamientos realizados, los cuales forman parte integral del
          presente informe de ejecución contractual.
        </p>

        <div className="overflow-x-auto border border-slate-900">
          <table className="w-full min-w-[520px] border-collapse text-center text-[0.88em]">
            <thead>
              <tr className="border-b border-slate-900 bg-slate-50 font-bold text-slate-950">
                <th className="w-[10%] border-r border-slate-900 px-2 py-2">
                  ÍTEM
                </th>
                <th className="w-[22%] border-r border-slate-900 px-2 py-2">
                  NRO. DE LA ORDEN DE VIAJE
                </th>
                <th className="w-[28%] border-r border-slate-900 px-2 py-2">
                  LUGAR DE DESPLAZAMIENTO
                </th>
                <th className="w-[20%] border-r border-slate-900 px-2 py-2">
                  FECHA DE DESPLAZAMIENTO INICIAL
                </th>
                <th className="w-[20%] px-2 py-2">
                  FECHA DE DESPLAZAMIENTO FINAL
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {travelRowsData.map((row) => (
                <tr key={row.item}>
                  <td className="border-r border-slate-900 px-2 py-1.5">
                    {row.item}
                  </td>
                  <td className="border-r border-slate-900 px-2 py-1.5">
                    {row.orderNumber}
                  </td>
                  <td className="border-r border-slate-900 px-2 py-1.5">
                    {row.destination}
                  </td>
                  <td className="border-r border-slate-900 px-2 py-1.5">
                    {row.startDate}
                  </td>
                  <td className="px-2 py-1.5">{row.endDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* E. Párrafo de Seguridad Social y Bloque Dual de Firmas */}
      <div className="mt-6 space-y-4 text-slate-800">
        <p className="text-justify">
          Para el trámite de la cuenta me permito adjuntar: (i) Documentos
          electrónicos enunciados como evidencias del cumplimiento de las
          obligaciones contractuales, (ii) los desplazamientos realizados y
          (iii) el pago de la planilla de seguridad social y parafiscal nro.{" "}
          <strong>{report.socialSecurityNumber || "__________"}</strong> de{" "}
          {planillaOperator} referente al mes de {planillaMonth}.
        </p>

        <p>Cordialmente,</p>

        {/* Firma del Contratista */}
        <div className="pt-2">
          <div className="mb-1 flex h-16 items-end">
            {signatureUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={signatureUrl}
                alt="Firma del contratista"
                className="max-h-14 max-w-[200px] object-contain"
              />
            ) : (
              <span className="text-[10px] italic text-slate-400">
                [Firma digital pendiente en Estación 01]
              </span>
            )}
          </div>
          <p className="font-bold text-slate-950">{fullName}</p>
          <p>Contratista</p>
          <p>C.C. No. {documentId}</p>
        </div>

        {/* Firma del Supervisor */}
        <div className="pt-6">
          <p className="font-bold text-slate-950">{supervisorName}</p>
          <p>
            Supervisor del contrato {contractNumber} de {contractYear}
          </p>
        </div>
      </div>

      {/* F. Sección Final: ANEXOS */}
      {annexMappings.length > 0 && (
        <div className="mt-8 space-y-6 border-t-2 border-dashed border-slate-300 pt-6">
          <h3 className="text-center text-[1.12em] font-bold uppercase tracking-wider text-slate-950">
            ANEXOS
          </h3>

          <div className="space-y-7">
            {annexMappings.map((item) => {
              const captures = getEvidenceCaptures(item.evidence);
              const caption =
                item.evidence.description?.trim() ||
                item.evidence.label?.trim();

              return (
                <div
                  key={item.evidence.id}
                  className="space-y-3 break-inside-avoid"
                >
                  <p className="text-[1em] font-bold text-slate-950">
                    {item.annexCode}
                  </p>

                  <div className="space-y-3">
                    {captures.map((cap, idx) => (
                      <SheetCaptureImage
                        key={cap.id}
                        blob={cap.imageBlob}
                        alt={`${item.annexCode} captura ${idx + 1}`}
                      />
                    ))}
                  </div>

                  {caption && (
                    <p className="text-center text-[0.95em] text-slate-700">
                      {caption}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pie de página oficial */}
      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-3 font-mono text-[10px] text-slate-500">
        <span />
        <span>GCCON-F-087 V3</span>
        <span>Vista Previa Oficial</span>
      </div>
    </section>
  );
}
