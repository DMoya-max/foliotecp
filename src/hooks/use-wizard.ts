"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { buildEmptyReport, useIndexedDB } from "@/hooks/use-indexed-db";
import type { MonthlyReport, UserProfile, WizardStep } from "@/types";

const ACTIVE_REPORT_STORAGE_KEY = "foliotec_active_report_id";

interface WizardContextValue {
  currentStep: WizardStep;
  goToStep: (step: WizardStep) => void;
  profile: UserProfile | null;
  reports: MonthlyReport[];
  activeReport: MonthlyReport | null;
  previousReport: MonthlyReport | null;
  isLoading: boolean;
  isSaving: boolean;
  lastSavedAt: string | null;
  stepCompletion: Record<WizardStep, boolean>;
  progressPercent: number;
  upsertProfile: (
    data: Omit<UserProfile, "id" | "updatedAt">
  ) => Promise<UserProfile>;
  updateActiveReport: (
    updater:
      | Partial<MonthlyReport>
      | ((prev: MonthlyReport) => MonthlyReport)
  ) => Promise<MonthlyReport>;
  selectReport: (reportId: string) => void;
  startNewReport: () => Promise<MonthlyReport>;
}

const WizardContext = React.createContext<WizardContextValue | null>(null);

function resolveStepFromPath(pathname: string): WizardStep {
  if (pathname.includes("/paso-2")) return 2;
  if (pathname.includes("/paso-3")) return 3;
  if (pathname.includes("/paso-4")) return 4;
  return 1;
}

export function WizardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    profile,
    reports,
    isLoading,
    upsertProfile: dbUpsertProfile,
    saveReport,
  } = useIndexedDB();

  const [activeReportId, setActiveReportId] = React.useState<string | null>(
    null
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [lastSavedAt, setLastSavedAt] = React.useState<string | null>(null);

  // Hidratar ID de reporte activo desde sessionStorage o el más reciente en IndexedDB
  React.useEffect(() => {
    if (isLoading) return;
    const storedId =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem(ACTIVE_REPORT_STORAGE_KEY)
        : null;

    if (storedId && reports.some((r) => r.id === storedId)) {
      setActiveReportId(storedId);
      return;
    }

    if (reports.length > 0) {
      const latest = reports[0];
      setActiveReportId(latest.id);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, latest.id);
      }
      return;
    }

    // Crear borrador inicial automáticamente si no existe ninguno
    const initial = buildEmptyReport(profile ?? undefined);
    void saveReport(initial).then((saved) => {
      setActiveReportId(saved.id);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, saved.id);
      }
    });
  }, [isLoading, reports, profile, saveReport]);

  const activeReport = React.useMemo(() => {
    if (!activeReportId) return reports[0] ?? null;
    return reports.find((r) => r.id === activeReportId) ?? reports[0] ?? null;
  }, [activeReportId, reports]);

  const previousReport = React.useMemo(() => {
    if (!activeReport) return null;
    const currentScore = activeReport.year * 12 + activeReport.month;
    const candidates = reports
      .filter(
        (r) => r.id !== activeReport.id && r.year * 12 + r.month < currentScore
      )
      .sort((a, b) => b.year * 12 + b.month - (a.year * 12 + a.month));
    return candidates[0] ?? null;
  }, [activeReport, reports]);

  const currentStep = resolveStepFromPath(pathname);

  const goToStep = React.useCallback(
    (step: WizardStep) => {
      router.push(`/app/paso-${step}`);
    },
    [router]
  );

  const upsertProfile = React.useCallback(
    async (data: Omit<UserProfile, "id" | "updatedAt">) => {
      setIsSaving(true);
      try {
        const saved = await dbUpsertProfile(data);
        setLastSavedAt(saved.updatedAt);
        return saved;
      } finally {
        setIsSaving(false);
      }
    },
    [dbUpsertProfile]
  );

  const updateActiveReport = React.useCallback(
    async (
      updater:
        | Partial<MonthlyReport>
        | ((prev: MonthlyReport) => MonthlyReport)
    ) => {
      setIsSaving(true);
      try {
        const base = activeReport ?? buildEmptyReport(profile ?? undefined);
        const next =
          typeof updater === "function"
            ? updater(base)
            : { ...base, ...updater };
        const saved = await saveReport(next);
        setActiveReportId(saved.id);
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, saved.id);
        }
        setLastSavedAt(saved.updatedAt);
        return saved;
      } finally {
        setIsSaving(false);
      }
    },
    [activeReport, profile, saveReport]
  );

  const selectReport = React.useCallback((reportId: string) => {
    setActiveReportId(reportId);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, reportId);
    }
  }, []);

  const startNewReport = React.useCallback(async () => {
    const nextNumber =
      reports.reduce((max, r) => Math.max(max, r.reportNumber), 0) + 1;
    const fresh = buildEmptyReport(profile ?? undefined, {
      reportNumber: nextNumber,
    });
    const saved = await saveReport(fresh);
    setActiveReportId(saved.id);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ACTIVE_REPORT_STORAGE_KEY, saved.id);
    }
    setLastSavedAt(saved.updatedAt);
    return saved;
  }, [profile, reports, saveReport]);

  const stepCompletion = React.useMemo<Record<WizardStep, boolean>>(() => {
    const step1Done = Boolean(
      profile &&
        profile.documentId &&
        profile.fullName &&
        profile.contractNumber &&
        profile.supervisorName &&
        profile.obligations.length > 0 &&
        profile.signatureBlob
    );

    const step2Done = Boolean(
      activeReport &&
        activeReport.periodStart &&
        activeReport.periodEnd &&
        activeReport.socialSecurityNumber &&
        (!activeReport.hasTravels || activeReport.travels.length > 0)
    );

    const step3Done = Boolean(
      profile &&
        profile.obligations.length > 0 &&
        activeReport &&
        profile.obligations.every((ob) => {
          const resp = activeReport.responses[ob.id];
          if (!resp) return false;
          if (!resp.executed) return true;
          return resp.actionsText.trim().length >= 15;
        })
    );

    const step4Done = Boolean(
      step1Done &&
        step2Done &&
        step3Done &&
        activeReport?.status === "exported"
    );

    return {
      1: step1Done,
      2: step2Done,
      3: step3Done,
      4: step4Done,
    };
  }, [profile, activeReport]);

  const progressPercent = React.useMemo(() => {
    const completed = Object.values(stepCompletion).filter(Boolean).length;
    return Math.round((completed / 4) * 100);
  }, [stepCompletion]);

  const value = React.useMemo<WizardContextValue>(
    () => ({
      currentStep,
      goToStep,
      profile,
      reports,
      activeReport,
      previousReport,
      isLoading,
      isSaving,
      lastSavedAt,
      stepCompletion,
      progressPercent,
      upsertProfile,
      updateActiveReport,
      selectReport,
      startNewReport,
    }),
    [
      currentStep,
      goToStep,
      profile,
      reports,
      activeReport,
      previousReport,
      isLoading,
      isSaving,
      lastSavedAt,
      stepCompletion,
      progressPercent,
      upsertProfile,
      updateActiveReport,
      selectReport,
      startNewReport,
    ]
  );

  return React.createElement(WizardContext.Provider, { value }, children);
}

export function useWizard(): WizardContextValue {
  const ctx = React.useContext(WizardContext);
  if (!ctx) {
    throw new Error("useWizard debe utilizarse dentro de WizardProvider.");
  }
  return ctx;
}
