import Dexie, { type EntityTable } from "dexie";
import type { MonthlyReport, UserProfile } from "@/types";

export const PRIMARY_PROFILE_ID = "primary-contractor-profile";

class FolioTecDatabase extends Dexie {
  profiles!: EntityTable<UserProfile, "id">;
  reports!: EntityTable<MonthlyReport, "id">;

  constructor() {
    super("FolioTecLocalDB");
    this.version(1).stores({
      profiles: "id, documentId, contractNumber, updatedAt",
      reports: "id, profileId, [year+month], status, updatedAt",
    });
  }
}

export const db = new FolioTecDatabase();

export async function getPrimaryProfile(): Promise<UserProfile | undefined> {
  return db.profiles.get(PRIMARY_PROFILE_ID);
}

export async function savePrimaryProfile(
  profile: Omit<UserProfile, "id" | "updatedAt">
): Promise<UserProfile> {
  const record: UserProfile = {
    ...profile,
    id: PRIMARY_PROFILE_ID,
    updatedAt: new Date().toISOString(),
  };
  await db.profiles.put(record);
  return record;
}

export async function saveReport(report: MonthlyReport): Promise<MonthlyReport> {
  const updated: MonthlyReport = {
    ...report,
    updatedAt: new Date().toISOString(),
  };
  await db.reports.put(updated);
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
