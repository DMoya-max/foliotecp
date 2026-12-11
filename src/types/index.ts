export interface Obligation {
  readonly id: string;
  readonly order: number;
  /** Texto literal contractual — INMUTABLE (solo lectura tras carga en el perfil). */
  readonly literal: string;
}

export interface UserProfile {
  id: string;
  documentId: string;
  /** Lugar de expedición de la cédula (ej. "Andes (Antioquia)"). */
  documentIssuePlace?: string;
  fullName: string;
  /** Ciudad de generación del oficio (ej. "Medellín"). */
  city?: string;
  contractNumber: string;
  contractYear: number;
  contractObject: string;
  /** Cláusula de valor y forma de pago del contrato. */
  paymentTermsText?: string;
  /** Plazo de ejecución contractual (ej. "hasta el 30 de diciembre de 2026."). */
  contractTermText?: string;
  regional: string;
  trainingCenter: string;
  supervisorName: string;
  supervisorRole: string;
  /** Firma manuscrita digitalizada en PNG con fondo transparente y márgenes recortados. */
  signatureBlob: Blob | null;
  signatureUpdatedAt: string | null;
  /** Obligaciones contractuales literales en modo solo lectura. */
  obligations: readonly Obligation[];
  /** Indica si las obligaciones ya quedaron bloqueadas como texto contractual inmutable. */
  obligationsLocked?: boolean;
  /** Últimas acciones de referencia por número de orden extraídas de un informe previo. */
  referenceActions?: Record<number, string>;
  /** API Key opcional de Google AI Studio (BYOK) guardada únicamente en IndexedDB local. */
  geminiApiKey?: string | null;
  /** Nombre del último archivo .docx/.pdf importado (si aplica). */
  sourceFileName?: string | null;
  updatedAt: string;
}

export interface TravelRow {
  id: string;
  orderNumber: string;
  destination: string;
  startDate: string;
  endDate: string;
  purpose: string;
}

export interface EvidenceCapture {
  id: string;
  imageBlob: Blob;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
  /** Indica si se aplicó difuminado de privacidad (Ley 1581 de 2012). */
  hasPrivacyBlur: boolean;
}

export interface Evidence {
  id: string;
  obligationId: string;
  label: string;
  description: string;
  /** Captura principal (retrocompatible con registros anteriores). */
  imageBlob: Blob;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
  /** Lista de 1 o varias capturas apiladas bajo este mismo Anexo (ej. Anexo 1.2 con 3 capturas). */
  captures?: EvidenceCapture[];
  /** Indica si se aplicó difuminado de privacidad (Ley 1581 de 2012). */
  hasPrivacyBlur: boolean;
  /** Activa el estilo de marco limpio en la vista previa y exportación. */
  frameStyle?: boolean;
  createdAt: string;
}

export interface ObligationResponse {
  obligationId: string;
  executed: boolean;
  actionsText: string;
  aiNormalized: boolean;
  evidences: Evidence[];
}

export type ReportStatus = "draft" | "ready" | "exported";

export type InformationClassification =
  | "PUBLICA"
  | "PUBLICA_CLASIFICADA"
  | "PUBLICA_RESERVADA";

export interface MonthlyReport {
  id: string;
  profileId: string;
  reportNumber: number;
  month: number;
  year: number;
  periodStart: string;
  periodEnd: string;
  /** Clasificación oficial de la información (GCCON-F-087 V3). Por defecto "PUBLICA". */
  clasificacionInformacion?: InformationClassification;
  socialSecurityNumber: string;
  socialSecurityOperator: string;
  socialSecurityPaymentDate: string;
  /** Valor mensual del periodo contractual (ej. "$ 6.800.000 COP"). */
  monthlyValue?: string;
  epsName: string;
  pensionFundName: string;
  arlName: string;
  hasTravels: boolean;
  travels: TravelRow[];
  responses: Record<string, ObligationResponse>;
  /** Último archivo .docx oficial generado y persistido localmente en IndexedDB. */
  ultimoDocxBlob?: Blob | null;
  /** Marca de tiempo ISO de la última exportación completada. */
  lastExportedAt?: string | null;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}

export type WizardStep = 1 | 2 | 3 | 4;

export interface AuditCheckItem {
  id: string;
  category: "perfil" | "periodo" | "obligaciones" | "evidencias" | "privacidad";
  severity: "ok" | "warning" | "error";
  title: string;
  detail: string;
  stepTarget: WizardStep;
}

export interface ParsedPreviousReport {
  documentId?: string;
  documentIssuePlace?: string;
  fullName?: string;
  city?: string;
  contractNumber?: string;
  contractYear?: number;
  contractObject?: string;
  paymentTermsText?: string;
  monthlyValue?: string;
  contractTermText?: string;
  regional?: string;
  trainingCenter?: string;
  supervisorName?: string;
  supervisorRole?: string;
  obligations: Obligation[];
  /** Última acción registrada por orden de obligación en el informe importado. */
  referenceActions?: Record<number, string>;
  /** Números de orden marcados explícitamente como inactivos / "No aplica" en el documento importado. */
  inactivityOrders?: number[];
  socialSecurityNumber?: string;
  socialSecurityOperator?: string;
  /** Firma manuscrita extraída y normalizada en PNG transparente (base64 sin prefijo data:) si se detectó en el .docx. */
  signatureBase64?: string;
}

export interface AnnexMapping {
  obligationOrder: number;
  obligationId: string;
  annexCode: string;
  evidence: Evidence;
}

export interface GeminiActionResult {
  accion_redactada: string;
  verbo_principal: string;
}

export interface GeminiEvidenceResult {
  etiqueta_tabla: string;
  pie_de_foto: string;
}

export type AuditSeverity = "error" | "warning" | "info";

export interface AuditHallazgo {
  obligacion_id: string;
  severidad: AuditSeverity;
  mensaje: string;
}

export interface GeminiAuditResult {
  aprobado: boolean;
  hallazgos: AuditHallazgo[];
}
