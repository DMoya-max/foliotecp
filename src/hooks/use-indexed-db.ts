"use client";

import { useCallback } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  db,
  PRIMARY_PROFILE_ID,
  savePrimaryProfile,
  saveReport as dbSaveReport,
  deleteReport as dbDeleteReport,
  getPreviousMonthReport,
} from "@/features/storage";
import type { MonthlyReport, ObligationResponse, UserProfile } from "@/types";

export function buildEmptyReport(
  profile?: UserProfile,
  overrides?: Partial<MonthlyReport>
): MonthlyReport {
  const now = new Date();
  const year = overrides?.year ?? now.getFullYear();
  const month = overrides?.month ?? now.getMonth() + 1;
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  const toISODate = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const responses: Record<string, ObligationResponse> = {};
  if (profile) {
    for (const ob of profile.obligations) {
      responses[ob.id] = {
        obligationId: ob.id,
        executed: true,
        actionsText: "",
        aiNormalized: false,
        evidences: [],
      };
    }
  }

  const nowIso = now.toISOString();
  return {
    id:
      overrides?.id ??
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `rep-${Date.now()}`),
    profileId: PRIMARY_PROFILE_ID,
    reportNumber: overrides?.reportNumber ?? 1,
    month,
    year,
    periodStart: overrides?.periodStart ?? toISODate(firstDay),
    periodEnd: overrides?.periodEnd ?? toISODate(lastDay),
    socialSecurityNumber: overrides?.socialSecurityNumber ?? "",
    socialSecurityOperator: overrides?.socialSecurityOperator ?? "Pago Simple",
    socialSecurityPaymentDate: overrides?.socialSecurityPaymentDate ?? "",
    monthlyValue: overrides?.monthlyValue ?? "$ 6.800.000 COP",
    epsName: overrides?.epsName ?? "",
    pensionFundName: overrides?.pensionFundName ?? "",
    arlName: overrides?.arlName ?? "",
    hasTravels: overrides?.hasTravels ?? false,
    travels: overrides?.travels ?? [],
    responses: overrides?.responses ?? responses,
    status: overrides?.status ?? "draft",
    createdAt: overrides?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
}

export function useIndexedDB() {
  const profile = useLiveQuery(
    async () => (await db.profiles.get(PRIMARY_PROFILE_ID)) ?? null,
    [],
    undefined
  );

  const reports = useLiveQuery(
    async () => db.reports.orderBy("updatedAt").reverse().toArray(),
    [],
    undefined
  );

  const isLoading = profile === undefined || reports === undefined;

  const upsertProfile = useCallback(
    async (data: Omit<UserProfile, "id" | "updatedAt">) => {
      return savePrimaryProfile(data);
    },
    []
  );

  const saveReport = useCallback(async (report: MonthlyReport) => {
    return dbSaveReport(report);
  }, []);

  const removeReport = useCallback(async (id: string) => {
    await dbDeleteReport(id);
  }, []);

  const findPreviousReport = useCallback(
    async (year: number, month: number, excludeId?: string) => {
      return getPreviousMonthReport(year, month, excludeId);
    },
    []
  );

  return {
    profile: profile ?? null,
    reports: reports ?? [],
    isLoading,
    upsertProfile,
    saveReport,
    removeReport,
    findPreviousReport,
  };
}
