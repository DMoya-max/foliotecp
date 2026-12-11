import Dexie, { type EntityTable } from "dexie";
import type {
  MonthlyReport,
  ObligationResponse,
  UserProfile,
} from "@/types";

export const PRIMARY_PROFILE_ID = "primary-contractor-profile";
export const GEMINI_SETTING_ID = "gemini-api-key";

export interface LocalSettingRecord {
  id: string;
  value: string | null;
  updatedAt: string;
}

class FolioTecDatabase extends Dexie {
  profiles!: EntityTable<UserProfile, "id">;
  reports!: EntityTable<MonthlyReport, "id">;
  settings!: EntityTable<LocalSettingRecord, "id">;

  constructor() {
    super("FolioTecLocalDB");
    this.version(1).stores({
      profiles: "id, documentId, contractNumber, updatedAt",
      reports: "id, profileId, [year+month], status, updatedAt",
    });
    this.version(2).stores({
      profiles: "id, documentId, contractNumber, updatedAt",
      reports: "id, profileId, [year+month], status, updatedAt",
      settings: "id, updatedAt",
    });
  }

  /** Alias semántico solicitado para el perfil local del contratista. */
  get perfil(): EntityTable<UserProfile, "id"> {
    return this.profiles;
  }

  /** Alias semántico solicitado para el historial mensual de informes. */
  get informes(): EntityTable<MonthlyReport, "id"> {
    return this.reports;
  }
}

export const db = new FolioTecDatabase();

let persistentStorageRequested = false;

/**
 * Solicita almacenamiento persistente al navegador para evitar que el sistema
 * operativo o Chrome purgue IndexedDB bajo presión de espacio.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    if (navigator.storage.persisted) {
      const alreadyPersisted = await navigator.storage.persisted();
      if (alreadyPersisted) return true;
    }
    if (persistentStorageRequested) return false;
    persistentStorageRequested = true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function getPrimaryProfile(): Promise<UserProfile | undefined> {
  return db.profiles.get(PRIMARY_PROFILE_ID);
}

export async function getGeminiApiKey(): Promise<string | null> {
  try {
    const setting = await db.settings.get(GEMINI_SETTING_ID);
    if (setting && typeof setting.value === "string" && setting.value.trim()) {
      return setting.value.trim();
    }
  } catch {
    // Fallback a perfil si la tabla settings aún no existe en una sesión antigua
  }
  const profile = await db.profiles.get(PRIMARY_PROFILE_ID);
  const fromProfile = profile?.geminiApiKey?.trim();
  return fromProfile || null;
}

export async function updateGeminiApiKey(
  apiKey: string | null
): Promise<string | null> {
  const normalized = apiKey?.trim() ? apiKey.trim() : null;
  const now = new Date().toISOString();

  await db.settings.put({
    id: GEMINI_SETTING_ID,
    value: normalized,
    updatedAt: now,
  });

  const existingProfile = await db.profiles.get(PRIMARY_PROFILE_ID);
  if (existingProfile) {
    await db.profiles.put({
      ...existingProfile,
      geminiApiKey: normalized,
      updatedAt: now,
    });
  }

  void requestPersistentStorage();
  return normalized;
}

export async function savePrimaryProfile(
  profile: Omit<UserProfile, "id" | "updatedAt">
): Promise<UserProfile> {
  const [existing, storedKey] = await Promise.all([
    db.profiles.get(PRIMARY_PROFILE_ID),
    db.settings.get(GEMINI_SETTING_ID).catch(() => undefined),
  ]);

  const resolvedApiKey =
    profile.geminiApiKey !== undefined
      ? profile.geminiApiKey
      : existing?.geminiApiKey ?? storedKey?.value ?? null;

  const resolvedLocked =
    profile.obligationsLocked !== undefined
      ? profile.obligationsLocked
      : existing?.obligationsLocked ?? false;

  const resolvedReferenceActions =
    profile.referenceActions !== undefined
      ? profile.referenceActions
      : existing?.referenceActions;

  const record: UserProfile = {
    ...profile,
    id: PRIMARY_PROFILE_ID,
    geminiApiKey: resolvedApiKey,
    obligationsLocked: resolvedLocked,
    referenceActions: resolvedReferenceActions,
    updatedAt: new Date().toISOString(),
  };

  await db.profiles.put(record);
  void requestPersistentStorage();
  return record;
}

export async function saveReport(report: MonthlyReport): Promise<MonthlyReport> {
  const existing = await db.reports.get(report.id);
  const updated: MonthlyReport = {
    ...report,
    ultimoDocxBlob:
      report.ultimoDocxBlob !== undefined
        ? report.ultimoDocxBlob
        : existing?.ultimoDocxBlob ?? null,
    lastExportedAt:
      report.lastExportedAt !== undefined
        ? report.lastExportedAt
        : existing?.lastExportedAt ?? null,
    updatedAt: new Date().toISOString(),
  };
  await db.reports.put(updated);
  void requestPersistentStorage();
  return updated;
}

export async function saveReportDocxBlob(
  reportId: string,
  docxBlob: Blob
): Promise<MonthlyReport | undefined> {
  const existing = await db.reports.get(reportId);
  if (!existing) return undefined;

  const now = new Date().toISOString();
  const updated: MonthlyReport = {
    ...existing,
    ultimoDocxBlob: docxBlob,
    lastExportedAt: now,
    status: "exported",
    updatedAt: now,
  };
  await db.reports.put(updated);
  void requestPersistentStorage();
  return updated;
}

export async function getReportById(
  id: string
): Promise<MonthlyReport | undefined> {
  return db.reports.get(id);
}

export async function listReports(): Promise<MonthlyReport[]> {
  return db.reports.orderBy("updatedAt").reverse().toArray();
}

export async function getLatestReport(): Promise<MonthlyReport | undefined> {
  const list = await db.reports.orderBy("updatedAt").reverse().limit(1).toArray();
  return list[0];
}

export async function deleteReport(id: string): Promise<void> {
  await db.reports.delete(id);
}

export async function getPreviousMonthReport(
  currentYear: number,
  currentMonth: number,
  excludeReportId?: string
): Promise<MonthlyReport | undefined> {
  const allReports = await db.reports.toArray();
  const currentScore = currentYear * 12 + currentMonth;

  const previous = allReports
    .filter((r) => r.id !== excludeReportId && r.year * 12 + r.month < currentScore)
    .sort((a, b) => b.year * 12 + b.month - (a.year * 12 + a.month));

  return previous[0];
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Clona un informe existente para el periodo mensual siguiente preservando datos
 * base (operador PILA, valor mensual, EPS/Pensión/ARL) sin arrastrar evidencias ni
 * archivos binarios del mes anterior.
 */
export function buildClonedReportForNextPeriod(
  source: MonthlyReport,
  profile?: UserProfile | null,
  nextReportNumber?: number
): MonthlyReport {
  const isDecember = source.month >= 12;
  const targetMonth = isDecember ? 1 : source.month + 1;
  const targetYear = isDecember ? source.year + 1 : source.year;

  const firstDay = new Date(targetYear, targetMonth - 1, 1);
  const lastDay = new Date(targetYear, targetMonth, 0);
  const nowIso = new Date().toISOString();

  const responses: Record<string, ObligationResponse> = {};
  const obligationIds = profile?.obligations?.length
    ? profile.obligations.map((o) => o.id)
    : Object.keys(source.responses);

  for (const obId of obligationIds) {
    responses[obId] = {
      obligationId: obId,
      executed: true,
      actionsText: "",
      aiNormalized: false,
      evidences: [],
    };
  }

  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `rep-${Date.now()}`,
    profileId: PRIMARY_PROFILE_ID,
    reportNumber: nextReportNumber ?? source.reportNumber + 1,
    month: targetMonth,
    year: targetYear,
    periodStart: formatIsoDate(firstDay),
    periodEnd: formatIsoDate(lastDay),
    socialSecurityNumber: "",
    socialSecurityOperator: source.socialSecurityOperator || "Pago Simple",
    socialSecurityPaymentDate: "",
    monthlyValue: source.monthlyValue || "$ 6.800.000 COP",
    epsName: source.epsName || "",
    pensionFundName: source.pensionFundName || "",
    arlName: source.arlName || "",
    hasTravels: false,
    travels: [],
    responses,
    ultimoDocxBlob: null,
    lastExportedAt: null,
    status: "draft",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
