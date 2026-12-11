import { z } from "zod";
import type { MonthlyReport, Obligation, UserProfile } from "@/types";

export const INACTIVITY_STANDARD_TEXT =
  "- Durante este periodo objeto de pago no se realizó esta actividad.";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_DOCX_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
  "",
] as const;

export const ALLOWED_IMPORT_DOCUMENT_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/octet-stream",
  "",
] as const;

export const ALLOWED_IMPORT_DOCUMENT_EXTENSIONS = [
  ".docx",
  ".pdf",
  ".txt",
  ".md",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_SIGNATURE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOCX_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const [yStr, mStr, dStr] = value.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const maxDay = new Date(y, m, 0).getDate();
  return d <= maxDay;
}

function isDateInsideMonth(value: string, year: number, month: number): boolean {
  if (!isValidCalendarIsoDate(value)) return false;
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  return value.startsWith(prefix);
}

export const obligationSchema = z.object({
  id: z.string().trim().min(1, "El ID de la obligación es requerido."),
  order: z.number().int().positive("El número de orden debe ser mayor a 0."),
  literal: z
    .string()
    .trim()
    .min(
      10,
      "Cada obligación contractual debe contener el texto literal completo (mínimo 10 caracteres)."
    ),
});

export const userProfileFormSchema = z.object({
  documentId: z
    .string()
    .trim()
    .min(5, "Ingresa un número de cédula válido.")
    .max(20, "Número de documento demasiado largo.")
    .regex(
      /^[0-9.\-]+$/,
      "La cédula solo debe contener números, puntos o guiones."
    ),
  documentIssuePlace: z.string().trim().optional(),
  fullName: z
    .string()
    .trim()
    .min(5, "Ingresa tus nombres y apellidos completos."),
  city: z.string().trim().optional(),
  contractNumber: z
    .string()
    .trim()
    .min(2, "Ingresa el número del contrato SENA."),
  contractYear: z
    .number({ message: "Ingresa un año válido." })
    .int()
    .min(2020, "Año de contrato inválido.")
    .max(2035, "Año de contrato inválido."),
  contractObject: z
    .string()
    .trim()
    .min(15, "Describe el objeto contractual tal como aparece en el contrato."),
  paymentTermsText: z.string().trim().optional(),
  contractTermText: z.string().trim().optional(),
  regional: z.string().trim().min(3, "Indica la Regional SENA."),
  trainingCenter: z
    .string()
    .trim()
    .min(3, "Indica el Centro de Formación o Dirección."),
  supervisorName: z
    .string()
    .trim()
    .min(5, "Ingresa el nombre completo del supervisor."),
  supervisorRole: z
    .string()
    .trim()
    .min(3, "Ingresa el cargo del supervisor."),
  obligations: z
    .array(obligationSchema)
    .min(
      1,
      "Debes cargar al menos una obligación contractual (literal e inmutable)."
    ),
});

export const travelRowSchema = z
  .object({
    id: z.string().min(1),
    orderNumber: z.string().trim().min(1, "Número de orden requerido."),
    destination: z.string().trim().min(2, "Destino requerido."),
    startDate: z
      .string()
      .refine(isValidCalendarIsoDate, "Fecha de inicio inválida (YYYY-MM-DD)."),
    endDate: z
      .string()
      .refine(isValidCalendarIsoDate, "Fecha de fin inválida (YYYY-MM-DD)."),
    purpose: z.string().trim().min(5, "Objeto del desplazamiento requerido."),
  })
  .refine((data) => data.startDate <= data.endDate, {
    message:
      "La fecha final del desplazamiento debe ser igual o posterior a la inicial.",
    path: ["endDate"],
  });

export const periodFormSchema = z
  .object({
    reportNumber: z
      .number({ message: "Ingresa el número de informe." })
      .int()
      .min(1, "El número de informe debe ser mayor o igual a 1."),
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2020).max(2035),
    periodStart: z
      .string()
      .min(1, "Selecciona la fecha de inicio del periodo.")
      .refine(isValidCalendarIsoDate, "Formato de fecha de inicio inválido."),
    periodEnd: z
      .string()
      .min(1, "Selecciona la fecha de fin del periodo.")
      .refine(isValidCalendarIsoDate, "Formato de fecha de fin inválido."),
    socialSecurityNumber: z
      .string()
      .trim()
      .min(4, "Ingresa el número de planilla PILA."),
    socialSecurityOperator: z.string().trim(),
    socialSecurityPaymentDate: z.string(),
    monthlyValue: z
      .string()
      .trim()
      .min(2, "Ingresa el valor mensual del periodo."),
    epsName: z.string().trim(),
    pensionFundName: z.string().trim(),
    arlName: z.string().trim(),
    hasTravels: z.boolean(),
    travels: z.array(travelRowSchema),
  })
  .superRefine((data, ctx) => {
    if (!isDateInsideMonth(data.periodStart, data.year, data.month)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La fecha de inicio debe pertenecer al mes y año seleccionados.",
        path: ["periodStart"],
      });
    }
    if (!isDateInsideMonth(data.periodEnd, data.year, data.month)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La fecha de fin debe pertenecer al mes y año seleccionados.",
        path: ["periodEnd"],
      });
    }
    if (data.periodStart > data.periodEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La fecha de fin debe ser igual o posterior a la fecha de inicio.",
        path: ["periodEnd"],
      });
    }
    if (data.hasTravels && data.travels.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Si reportas desplazamientos, agrega al menos un registro en la tabla.",
        path: ["travels"],
      });
    }
    if (data.hasTravels) {
      data.travels.forEach((tr, idx) => {
        if (tr.startDate < data.periodStart || tr.endDate > data.periodEnd) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `El desplazamiento #${idx + 1} debe estar dentro del periodo reportado (${data.periodStart} a ${data.periodEnd}).`,
            path: ["travels", idx, "startDate"],
          });
        }
      });
    }
  });

export const obligationResponseSchema = z
  .object({
    obligationId: z.string().min(1),
    executed: z.boolean(),
    actionsText: z.string(),
    aiNormalized: z.boolean(),
  })
  .refine(
    (data) => !data.executed || data.actionsText.trim().length >= 15,
    {
      message:
        "Para obligaciones ejecutadas, describe las acciones realizadas (mínimo 15 caracteres).",
      path: ["actionsText"],
    }
  );

export const anexoCaptureMetaSchema = z.object({
  fileKey: z.string().min(1, "Referencia de imagen requerida."),
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES, {
    message: "Formato de imagen no permitido (usa PNG, JPEG o WebP).",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive("La imagen está vacía.")
    .max(
      MAX_IMAGE_SIZE_BYTES,
      "Cada imagen de evidencia debe pesar máximo 10 MB."
    ),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  hasPrivacyBlur: z.boolean().optional(),
});

export const anexoPayloadSchema = z.object({
  id: z.string().min(1),
  annexCode: z
    .string()
    .trim()
    .regex(/^Anexo\s+\d+(?:\.\d+)?$/, "Código de anexo inválido (Anexo X.Y)."),
  label: z.string().trim().max(240),
  description: z.string().trim().max(800),
  captures: z
    .array(anexoCaptureMetaSchema)
    .min(1, "Cada anexo debe incluir al menos una imagen."),
});

export const obligacionExportSchema = z.object({
  obligationId: z.string().min(1),
  order: z.number().int().positive(),
  literal: z.string().trim().min(10),
  executed: z.boolean(),
  actionsText: z.string(),
  annexes: z.array(anexoPayloadSchema),
});

export const generarInformePayloadSchema = z
  .object({
    format: z.enum(["docx", "pdf"]).default("docx"),
    requireSignature: z.boolean().default(true),
    hasSignature: z.boolean(),
    typography: z
      .object({
        fontFamily: z
          .enum(["Calibri", "Arial", "Times New Roman", "Carlito"])
          .default("Calibri"),
        fontSizePt: z.number().min(9).max(14).default(11),
      })
      .optional(),
    profile: z.object({
      documentId: z.string().trim().min(5),
      documentIssuePlace: z.string().trim().optional(),
      fullName: z.string().trim().min(5),
      city: z.string().trim().optional(),
      contractNumber: z.string().trim().min(2),
      contractYear: z.number().int().min(2020).max(2035),
      contractObject: z.string().trim().min(10),
      paymentTermsText: z.string().trim().optional(),
      contractTermText: z.string().trim().optional(),
      regional: z.string().trim().optional(),
      trainingCenter: z.string().trim().min(3),
      supervisorName: z.string().trim().min(3),
      supervisorRole: z.string().trim().optional(),
    }),
    report: z.object({
      reportNumber: z.number().int().min(1),
      month: z.number().int().min(1).max(12),
      year: z.number().int().min(2020).max(2035),
      periodStart: z.string().refine(isValidCalendarIsoDate),
      periodEnd: z.string().refine(isValidCalendarIsoDate),
      clasificacionInformacion: z
        .enum(["PUBLICA", "PUBLICA_CLASIFICADA", "PUBLICA_RESERVADA"])
        .default("PUBLICA"),
      socialSecurityNumber: z.string().trim().min(3),
      socialSecurityOperator: z.string().trim().default("Pago Simple"),
      monthlyValue: z.string().trim().optional(),
      hasTravels: z.boolean(),
      travels: z.array(travelRowSchema),
    }),
    obligations: z.array(obligacionExportSchema).min(1),
    originalObligations: z.array(obligationSchema).optional(),
  })
  .superRefine((data, ctx) => {
    // 1. Validar consistencia de fechas dentro del periodo reportado
    if (
      !isDateInsideMonth(
        data.report.periodStart,
        data.report.year,
        data.report.month
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "periodStart debe estar dentro del mes y año reportados.",
        path: ["report", "periodStart"],
      });
    }

    if (
      !isDateInsideMonth(
        data.report.periodEnd,
        data.report.year,
        data.report.month
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "periodEnd debe estar dentro del mes y año reportados.",
        path: ["report", "periodEnd"],
      });
    }

    if (data.report.periodStart > data.report.periodEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "periodStart no puede ser mayor que periodEnd.",
        path: ["report", "periodEnd"],
      });
    }

    if (data.report.hasTravels) {
      if (data.report.travels.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "hasTravels es true pero no se enviaron desplazamientos.",
          path: ["report", "travels"],
        });
      }
      data.report.travels.forEach((tr, idx) => {
        if (
          tr.startDate < data.report.periodStart ||
          tr.endDate > data.report.periodEnd
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Desplazamiento #${idx + 1} fuera del rango del periodo reportado.`,
            path: ["report", "travels", idx],
          });
        }
      });
    }

    // 2. Validar presencia de firma antes de exportar
    if (data.requireSignature && !data.hasSignature) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Debes guardar o adjuntar la firma del contratista antes de exportar.",
        path: ["hasSignature"],
      });
    }

    // 3. Validar inmutabilidad de obligaciones si se proveen originales
    if (data.originalObligations && data.originalObligations.length > 0) {
      const originalById = new Map(
        data.originalObligations.map((ob) => [ob.id, ob])
      );
      data.obligations.forEach((ob, idx) => {
        const orig = originalById.get(ob.obligationId);
        if (orig && orig.literal.trim() !== ob.literal.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `El texto literal de la obligación #${ob.order} es inmutable y fue alterado.`,
            path: ["obligations", idx, "literal"],
          });
        }
      });
    }

    // 4. Validar reglas de ejecución, inactividad y numeración cruzada Anexo X.Y
    data.obligations.forEach((ob, idx) => {
      if (!ob.executed) {
        if (ob.annexes.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `La obligación #${ob.order} está marcada como "No aplica" y no puede tener anexos.`,
            path: ["obligations", idx, "annexes"],
          });
        }
        const trimmedAction = ob.actionsText.trim();
        if (
          trimmedAction.length > 0 &&
          trimmedAction !== INACTIVITY_STANDARD_TEXT
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `La obligación #${ob.order} está marcada como "No aplica" y debe usar únicamente el texto estándar de inactividad.`,
            path: ["obligations", idx, "actionsText"],
          });
        }
        return;
      }

      if (ob.actionsText.trim().length < 15) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `La obligación #${ob.order} está ejecutada pero requiere al menos 15 caracteres en acciones realizadas.`,
          path: ["obligations", idx, "actionsText"],
        });
      }

      const total = ob.annexes.length;
      ob.annexes.forEach((anx, anxIdx) => {
        const expectedCode =
          total === 1
            ? `Anexo ${ob.order}`
            : `Anexo ${ob.order}.${anxIdx + 1}`;
        const acceptableSingleAlt = `Anexo ${ob.order}.1`;
        const matches =
          total === 1
            ? anx.annexCode === expectedCode ||
              anx.annexCode === acceptableSingleAlt
            : anx.annexCode === expectedCode;

        if (!matches) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Numeración cruzada inválida en obligación #${ob.order}: se esperaba "${expectedCode}" y llegó "${anx.annexCode}".`,
            path: ["obligations", idx, "annexes", anxIdx, "annexCode"],
          });
        }
      });
    });
  });

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validateUploadedFile(
  file: Pick<File, "name" | "type" | "size">,
  options: {
    allowedMimes: readonly string[];
    maxBytes: number;
    allowedExtensions?: readonly string[];
    label?: string;
  }
): FileValidationResult {
  const label = options.label ?? "archivo";
  if (file.size <= 0) {
    return { valid: false, error: `El ${label} está vacío.` };
  }
  if (file.size > options.maxBytes) {
    const maxMb = (options.maxBytes / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `El ${label} supera el límite permitido de ${maxMb} MB.`,
    };
  }
  const lowerName = file.name.toLowerCase();
  const extMatch = options.allowedExtensions?.some((ext) =>
    lowerName.endsWith(ext)
  );
  const mimeMatch = options.allowedMimes.includes(file.type);

  if (!mimeMatch && !extMatch) {
    return {
      valid: false,
      error: `Formato no soportado para el ${label}.`,
    };
  }

  return { valid: true };
}

export function validateObligationsImmutability(
  original: readonly Obligation[],
  current: readonly Obligation[]
): { valid: boolean; violations: Array<{ order: number; message: string }> } {
  const originalMap = new Map(original.map((o) => [o.id, o]));
  const violations: Array<{ order: number; message: string }> = [];

  for (const item of current) {
    const orig = originalMap.get(item.id);
    if (orig && orig.literal.trim() !== item.literal.trim()) {
      violations.push({
        order: item.order,
        message: `El texto literal de la obligación #${item.order} fue modificado.`,
      });
    }
  }

  return { valid: violations.length === 0, violations };
}

export interface InformeValidationSummary {
  valid: boolean;
  errors: string[];
  warnings: string[];
  issuesByObligation: Record<string, string[]>;
}

export function validateInformeForExport(
  profile: UserProfile | null,
  report: MonthlyReport | null
): InformeValidationSummary {
  const errors: string[] = [];
  const warnings: string[] = [];
  const issuesByObligation: Record<string, string[]> = {};

  if (!profile) {
    errors.push("Falta configurar el perfil del contratista en Estación 01.");
    return { valid: false, errors, warnings, issuesByObligation };
  }

  if (!report) {
    errors.push("No hay un informe activo seleccionado.");
    return { valid: false, errors, warnings, issuesByObligation };
  }

  const profileResult = userProfileFormSchema.safeParse({
    documentId: profile.documentId,
    documentIssuePlace: profile.documentIssuePlace,
    fullName: profile.fullName,
    city: profile.city,
    contractNumber: profile.contractNumber,
    contractYear: profile.contractYear,
    contractObject: profile.contractObject,
    paymentTermsText: profile.paymentTermsText,
    contractTermText: profile.contractTermText,
    regional: profile.regional,
    trainingCenter: profile.trainingCenter,
    supervisorName: profile.supervisorName,
    supervisorRole: profile.supervisorRole,
    obligations: [...profile.obligations],
  });

  if (!profileResult.success) {
    for (const issue of profileResult.error.issues) {
      errors.push(issue.message);
    }
  }

  if (!profile.signatureBlob) {
    errors.push(
      "Debes trazar o cargar tu firma digital en Estación 01 antes de exportar."
    );
  }

  const periodResult = periodFormSchema.safeParse({
    reportNumber: report.reportNumber,
    month: report.month,
    year: report.year,
    periodStart: report.periodStart,
    periodEnd: report.periodEnd,
    socialSecurityNumber: report.socialSecurityNumber,
    socialSecurityOperator: report.socialSecurityOperator,
    socialSecurityPaymentDate: report.socialSecurityPaymentDate,
    monthlyValue: report.monthlyValue ?? "",
    epsName: report.epsName,
    pensionFundName: report.pensionFundName,
    arlName: report.arlName,
    hasTravels: report.hasTravels,
    travels: report.travels,
  });

  if (!periodResult.success) {
    for (const issue of periodResult.error.issues) {
      errors.push(issue.message);
    }
  }

  for (const ob of profile.obligations) {
    const resp = report.responses[ob.id];
    const obIssues: string[] = [];

    if (!resp) {
      obIssues.push("Falta diligenciar esta obligación en Estación 03.");
    } else if (!resp.executed) {
      if (resp.evidences.length > 0) {
        obIssues.push(
          "Una obligación marcada como 'No aplica' debe tener 0 anexos."
        );
      }
    } else {
      if (resp.actionsText.trim().length < 15) {
        obIssues.push(
          "Falta describir las acciones realizadas (mínimo 15 caracteres)."
        );
      }
      if (resp.evidences.length === 0) {
        warnings.push(
          `Obligación #${ob.order} ejecutada no tiene anexos visuales adjuntos.`
        );
      } else {
        const unblurred = resp.evidences.some((ev) => !ev.hasPrivacyBlur);
        if (unblurred) {
          warnings.push(
            `Obligación #${ob.order}: verifica si las capturas tienen datos personales que requieran difuminado (Ley 1581).`
          );
        }
        for (const ev of resp.evidences) {
          const caps =
            ev.captures && ev.captures.length > 0
              ? ev.captures
              : [
                  {
                    imageBlob: ev.imageBlob,
                    mimeType: ev.mimeType,
                  },
                ];
          for (const cap of caps) {
            if (cap.imageBlob.size > MAX_IMAGE_SIZE_BYTES) {
              obIssues.push("Una captura excede el tamaño máximo de 10 MB.");
            }
            if (
              !ALLOWED_IMAGE_MIME_TYPES.includes(
                cap.mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
              )
            ) {
              obIssues.push(`Formato de imagen no permitido: ${cap.mimeType}.`);
            }
          }
        }
      }
    }

    if (obIssues.length > 0) {
      issuesByObligation[ob.id] = obIssues;
      for (const msg of obIssues) {
        errors.push(`Obligación #${ob.order}: ${msg}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    issuesByObligation,
  };
}

export type UserProfileFormValues = z.infer<typeof userProfileFormSchema>;
export type PeriodFormValues = z.infer<typeof periodFormSchema>;
export type ObligationResponseFormValues = z.infer<
  typeof obligationResponseSchema
>;
export type GenerarInformePayload = z.infer<typeof generarInformePayloadSchema>;
