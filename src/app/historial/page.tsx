"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Trash2,
  FolderOpen,
  PlusCircle,
  ArrowLeft,
  Calendar,
  HardDrive,
  CopyPlus,
  Download,
} from "lucide-react";
import { buildEmptyReport, useIndexedDB } from "@/hooks/use-indexed-db";
import type { MonthlyReport } from "@/types";
import { SenaBadge } from "@/components/shared/sena-badge";
import { OfflineBanner } from "@/components/shared/offline-banner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const MONTH_NAMES = [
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

const ACTIVE_REPORT_STORAGE_KEY = "foliotec_active_report_id";

export default function HistorialPage() {
  const router = useRouter();
  const {
    profile,
    reports,
    isLoading,
    saveReport,
    removeReport,
    cloneReport,
  } = useIndexedDB();

  const handleOpenReport = (id: string) => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, id);
    }
    router.push("/app/paso-3");
  };

  const handleCloneReport = async (report: MonthlyReport) => {
    const cloned = await cloneReport(report);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, cloned.id);
    }
    router.push("/app/paso-2");
  };

  const handleDownloadSavedDocx = (report: MonthlyReport) => {
    if (!report.ultimoDocxBlob) return;
    const url = URL.createObjectURL(report.ultimoDocxBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Informe_${report.reportNumber}_${report.year}.${String(
      report.month
    ).padStart(2, "0")}_GCCON-F-087-V3.docx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCreateNew = async () => {
    const nextNumber =
      reports.reduce((max, r) => Math.max(max, r.reportNumber), 0) + 1;
    const fresh = buildEmptyReport(profile ?? undefined, {
      reportNumber: nextNumber,
    });
    const saved = await saveReport(fresh);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, saved.id);
    }
    router.push("/app/paso-2");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <OfflineBanner />

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/">
            <SenaBadge />
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/app">
                <ArrowLeft className="h-4 w-4" />
                Volver al Asistente
              </Link>
            </Button>
            <Button size="sm" onClick={handleCreateNew}>
              <PlusCircle className="h-4 w-4" />
              Nuevo Informe
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
              Historial Local de Informes
            </h1>
            <p className="text-sm text-slate-600">
              Todos tus borradores e informes exportados se guardan únicamente
              en IndexedDB de este navegador.
            </p>
          </div>
          <Badge variant="sena">
            <HardDrive className="h-3.5 w-3.5" />
            {reports.length} informe(s) local(es)
          </Badge>
        </div>

        {isLoading ? (
          <p className="py-12 text-center text-sm text-slate-500">
            Cargando historial local...
          </p>
        ) : reports.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-10 w-10 text-slate-300" />
              <h2 className="mt-3 text-base font-bold text-slate-800">
                No tienes borradores guardados todavía
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Crea tu primer informe mensual GCCON-F-087 V3 para comenzar.
              </p>
              <Button className="mt-5" onClick={handleCreateNew}>
                <PlusCircle className="h-4 w-4" />
                Crear primer informe
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.map((report) => {
              const evidenceCount = Object.values(report.responses).reduce(
                (acc, r) => acc + (r.executed ? r.evidences.length : 0),
                0
              );
              const monthLabel =
                MONTH_NAMES[(report.month - 1) % 12] ?? `Mes ${report.month}`;

              return (
                <Card key={report.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle>
                          Informe #{report.reportNumber} — {monthLabel}{" "}
                          {report.year}
                        </CardTitle>
                        <CardDescription className="mt-1 flex items-center gap-1.5 text-xs">
                          <Calendar className="h-3.5 w-3.5" />
                          {report.periodStart || "—"} al{" "}
                          {report.periodEnd || "—"}
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          report.status === "exported" ? "sena" : "outline"
                        }
                      >
                        {report.status === "exported"
                          ? "Exportado"
                          : "Borrador"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                      <span className="rounded-md bg-slate-100 px-2 py-1">
                        Planilla: {report.socialSecurityNumber || "Pendiente"}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-1">
                        Anexos: {evidenceCount}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="text-[11px] text-slate-500">
                        Editado{" "}
                        {new Date(report.updatedAt).toLocaleDateString("es-CO")}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {report.ultimoDocxBlob && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadSavedDocx(report)}
                            title="Descargar último .docx guardado en IndexedDB"
                          >
                            <Download className="h-4 w-4 text-[#39A900]" />
                            .docx
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleCloneReport(report)}
                          title="Clonar datos base para el mes siguiente"
                        >
                          <CopyPlus className="h-4 w-4 text-[#39A900]" />
                          Clonar mes
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void removeReport(report.id)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                          Eliminar
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleOpenReport(report.id)}
                        >
                          <FolderOpen className="h-4 w-4" />
                          Abrir
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
