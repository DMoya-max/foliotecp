"use client";

import * as React from "react";
import {
  FileSpreadsheet,
  Banknote,
  Plane,
  ArrowRight,
  Plus,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { useWizard } from "@/hooks/use-wizard";
import { periodFormSchema } from "@/lib/validators/informeSchema";
import { StationEyebrow, StatusPill } from "@/components/atoms";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import type { MonthlyReport, TravelRow } from "@/types";

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function computeMonthBounds(year: number, month: number) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return { periodStart: fmt(start), periodEnd: fmt(end) };
}

export default function Estacion02PeriodoPage() {
  const { activeReport, updateActiveReport, goToStep, isLoading } = useWizard();

  if (isLoading || !activeReport) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Cargando parámetros del periodo...
      </div>
    );
  }

  return (
    <Estacion02PeriodoForm
      key={activeReport.id}
      activeReport={activeReport}
      updateActiveReport={updateActiveReport}
      goToStep={goToStep}
    />
  );
}

function Estacion02PeriodoForm({
  activeReport,
  updateActiveReport,
  goToStep,
}: {
  activeReport: MonthlyReport;
  updateActiveReport: (
    updater:
      | Partial<MonthlyReport>
      | ((prev: MonthlyReport) => MonthlyReport)
  ) => Promise<MonthlyReport>;
  goToStep: (step: 1 | 2 | 3 | 4) => void;
}) {
  const [month, setMonth] = React.useState(() => activeReport.month);
  const [year] = React.useState(() => activeReport.year);
  const [periodStart, setPeriodStart] = React.useState(
    () => activeReport.periodStart
  );
  const [periodEnd, setPeriodEnd] = React.useState(
    () => activeReport.periodEnd
  );
  const [socialSecurityNumber, setSocialSecurityNumber] = React.useState(
    () => activeReport.socialSecurityNumber ?? ""
  );
  const [monthlyValue, setMonthlyValue] = React.useState(
    () => activeReport.monthlyValue ?? ""
  );
  const [hasTravels, setHasTravels] = React.useState(
    () => activeReport.hasTravels
  );
  const [travels, setTravels] = React.useState<TravelRow[]>(
    () => activeReport.travels
  );
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );

  const hasEditedRef = React.useRef(false);

  React.useEffect(() => {
    if (!hasEditedRef.current) return;
    const timer = setTimeout(() => {
      void updateActiveReport({
        month,
        year,
        periodStart,
        periodEnd,
        socialSecurityNumber: socialSecurityNumber.trim(),
        monthlyValue: monthlyValue.trim(),
        hasTravels,
        travels: hasTravels ? travels : [],
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [
    month,
    year,
    periodStart,
    periodEnd,
    socialSecurityNumber,
    monthlyValue,
    hasTravels,
    travels,
    updateActiveReport,
  ]);

  const handleMonthChange = (nextMonth: number) => {
    hasEditedRef.current = true;
    setMonth(nextMonth);
    setValidationError(null);
    const bounds = computeMonthBounds(year, nextMonth);
    setPeriodStart(bounds.periodStart);
    setPeriodEnd(bounds.periodEnd);
  };

  const handleAddTravel = () => {
    hasEditedRef.current = true;
    setValidationError(null);
    setTravels((prev) => [
      ...prev,
      {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `tr-${Date.now()}`,
        orderNumber: "",
        destination: "",
        startDate: periodStart,
        endDate: periodStart,
        purpose: "",
      },
    ]);
  };

  const handleUpdateTravel = (
    id: string,
    field: keyof TravelRow,
    value: string
  ) => {
    hasEditedRef.current = true;
    setValidationError(null);
    setTravels((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveTravel = (id: string) => {
    hasEditedRef.current = true;
    setValidationError(null);
    setTravels((prev) => prev.filter((r) => r.id !== id));
  };

  const handleContinue = async () => {
    const check = periodFormSchema.safeParse({
      reportNumber: activeReport.reportNumber ?? 1,
      month,
      year,
      periodStart,
      periodEnd,
      socialSecurityNumber: socialSecurityNumber.trim(),
      socialSecurityOperator:
        activeReport.socialSecurityOperator || "Pago Simple",
      socialSecurityPaymentDate: activeReport.socialSecurityPaymentDate || "",
      monthlyValue: monthlyValue.trim(),
      epsName: activeReport.epsName || "",
      pensionFundName: activeReport.pensionFundName || "",
      arlName: activeReport.arlName || "",
      hasTravels,
      travels: hasTravels ? travels : [],
    });

    if (!check.success) {
      setValidationError(
        check.error.issues[0]?.message ||
          "Verifica los campos del periodo antes de continuar."
      );
      return;
    }

    setValidationError(null);
    hasEditedRef.current = false;
    await updateActiveReport({
      month,
      year,
      periodStart,
      periodEnd,
      socialSecurityNumber: socialSecurityNumber.trim(),
      monthlyValue: monthlyValue.trim(),
      hasTravels,
      travels: hasTravels ? travels : [],
    });
    goToStep(3);
  };

  return (
    <div className="w-full space-y-6">
      {/* Cabecera de Estación 02 alineada a la izquierda igual que Estación 01 */}
      <div className="mb-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end sm:gap-4">
        <div className="text-left">
          <StationEyebrow accent="sena">
            ESTACIÓN 02 • VENTANA TEMPORAL
          </StationEyebrow>
          <h1 className="mt-0.5 text-left text-xl font-bold tracking-tight text-slate-900 sm:text-[22px]">
            Parámetros del Periodo Mensual
          </h1>
          <p className="mt-1 text-left text-sm text-slate-500">
            Configura las fechas de ejecución, seguridad social y desplazamientos
            que alimentarán el encabezado oficial GCCON-F-087 V3.
          </p>
        </div>
        <StatusPill variant="neutral" mono className="shrink-0 px-3 py-1">
          Formato GCCON-F-087 V3
        </StatusPill>
      </div>

      {/* Tarjeta Central Amplia */}
      <section className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-lg sm:space-y-6 sm:p-6 lg:p-8">
        {/* Fila 1: 3 columnas */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <Label
              htmlFor="st2-month"
              className="text-sm font-medium text-slate-700"
            >
              Mes del Informe
            </Label>
            <select
              id="st2-month"
              value={month}
              onChange={(e) => handleMonthChange(Number(e.target.value))}
              className="mt-2 flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#39A900]"
            >
              {MONTHS.map((label, idx) => (
                <option key={label} value={idx + 1}>
                  {label} {year}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <Label
              htmlFor="st2-start"
              className="text-sm font-medium text-slate-700"
            >
              Fecha de Inicio
            </Label>
            <Input
              id="st2-start"
              type="date"
              value={periodStart}
              onChange={(e) => {
                hasEditedRef.current = true;
                setValidationError(null);
                setPeriodStart(e.target.value);
              }}
              className="mt-2 h-11 rounded-xl border-slate-200 bg-white font-mono text-base text-slate-900"
            />
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <Label
              htmlFor="st2-end"
              className="text-sm font-medium text-slate-700"
            >
              Fecha de Fin
            </Label>
            <Input
              id="st2-end"
              type="date"
              value={periodEnd}
              onChange={(e) => {
                hasEditedRef.current = true;
                setValidationError(null);
                setPeriodEnd(e.target.value);
              }}
              className="mt-2 h-11 rounded-xl border-slate-200 bg-white font-mono text-base text-slate-900"
            />
          </div>
        </div>

        {/* Fila 2: 2 columnas */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <Label
              htmlFor="st2-pila"
              className="text-sm font-medium text-slate-700"
            >
              Número de Planilla Pago Simple
            </Label>
            <div className="relative mt-2">
              <FileSpreadsheet className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <Input
                id="st2-pila"
                value={socialSecurityNumber}
                onChange={(e) => {
                  hasEditedRef.current = true;
                  setValidationError(null);
                  setSocialSecurityNumber(e.target.value);
                }}
                placeholder="Ej. PS-98451203"
                className="h-11 rounded-xl border-slate-200 bg-white pl-11 font-mono text-base font-medium text-slate-900"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <Label
              htmlFor="st2-value"
              className="text-sm font-medium text-slate-700"
            >
              Valor Mensual del Periodo
            </Label>
            <div className="relative mt-2">
              <Banknote className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#39A900]" />
              <Input
                id="st2-value"
                value={monthlyValue}
                onChange={(e) => {
                  hasEditedRef.current = true;
                  setValidationError(null);
                  setMonthlyValue(e.target.value);
                }}
                placeholder="Ej. $ 6.800.000 COP"
                className="h-11 rounded-xl border-slate-200 bg-white pl-11 font-mono text-base font-semibold text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Fila 3: Desplazamientos y Comisiones */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600">
                <Plane className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">
                  Desplazamientos y Comisiones
                </p>
                <p className="text-sm text-slate-500">
                  ¿Realizaste desplazamientos fuera de la sede habitual durante
                  este mes?
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-mono text-xs font-medium text-slate-600">
                {hasTravels
                  ? `${travels.length} registro(s)`
                  : "Automático: N/A"}
              </span>
              <Switch
                checked={hasTravels}
                onCheckedChange={(checked) => {
                  hasEditedRef.current = true;
                  setHasTravels(checked);
                  if (checked && travels.length === 0) {
                    handleAddTravel();
                  }
                }}
                aria-label="Activar desplazamientos y comisiones"
              />
            </div>
          </div>

          {hasTravels && (
            <div className="mt-5 space-y-3 border-t border-slate-200 pt-5">
              {travels.map((tr) => (
                <div
                  key={tr.id}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 md:grid-cols-12"
                >
                  <Input
                    placeholder="Orden (OV-001)"
                    value={tr.orderNumber}
                    onChange={(e) =>
                      handleUpdateTravel(tr.id, "orderNumber", e.target.value)
                    }
                    className="h-11 min-h-[44px] text-sm md:col-span-2"
                  />
                  <Input
                    placeholder="Destino"
                    value={tr.destination}
                    onChange={(e) =>
                      handleUpdateTravel(tr.id, "destination", e.target.value)
                    }
                    className="h-11 min-h-[44px] text-sm md:col-span-2"
                  />
                  <Input
                    type="date"
                    aria-label="Fecha inicial del desplazamiento"
                    value={tr.startDate}
                    onChange={(e) =>
                      handleUpdateTravel(tr.id, "startDate", e.target.value)
                    }
                    className="h-11 min-h-[44px] text-sm md:col-span-2"
                  />
                  <Input
                    type="date"
                    aria-label="Fecha final del desplazamiento"
                    value={tr.endDate}
                    onChange={(e) =>
                      handleUpdateTravel(tr.id, "endDate", e.target.value)
                    }
                    className="h-11 min-h-[44px] text-sm md:col-span-2"
                  />
                  <Input
                    placeholder="Objeto del viaje"
                    value={tr.purpose}
                    onChange={(e) =>
                      handleUpdateTravel(tr.id, "purpose", e.target.value)
                    }
                    className="h-11 min-h-[44px] text-sm md:col-span-3"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveTravel(tr.id)}
                    className="h-11 w-full text-red-600 hover:bg-red-50 md:col-span-1 md:w-10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={handleAddTravel}
                className="h-10 rounded-xl text-sm"
              >
                <Plus className="h-4 w-4 text-[#39A900]" />
                Agregar desplazamiento
              </Button>
            </div>
          )}
        </div>

        {validationError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}
      </section>

      {/* Acción Inferior */}
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={handleContinue}
          className="h-12 w-full rounded-xl bg-[#39A900] px-7 text-sm font-semibold text-white shadow-sm hover:bg-[#2E8700] sm:w-auto"
        >
          Ir al Estudio de Tarjetas
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
