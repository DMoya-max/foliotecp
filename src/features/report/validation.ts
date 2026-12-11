import { z } from "zod";

export const obligationSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  literal: z
    .string()
    .trim()
    .min(10, "Cada obligación contractual debe contener el texto literal completo."),
});

export const userProfileFormSchema = z.object({
  documentId: z
    .string()
    .trim()
    .min(5, "Ingresa un número de cédula válido.")
    .max(20, "Número de documento demasiado largo.")
    .regex(/^[0-9.\-]+$/, "La cédula solo debe contener números, puntos o guiones."),
  fullName: z
    .string()
    .trim()
    .min(5, "Ingresa tus nombres y apellidos completos."),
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
    .min(1, "Debes cargar al menos una obligación contractual (literal e inmutable)."),
});

export const travelRowSchema = z.object({
  id: z.string().min(1),
  orderNumber: z.string().trim().min(1, "Número de orden requerido."),
  destination: z.string().trim().min(2, "Destino requerido."),
  startDate: z.string().min(1, "Fecha de inicio requerida."),
  endDate: z.string().min(1, "Fecha de fin requerida."),
  purpose: z.string().trim().min(5, "Objeto del desplazamiento requerido."),
});

export const periodFormSchema = z
  .object({
    reportNumber: z
      .number({ message: "Ingresa el número de informe." })
      .int()
      .min(1, "El número de informe debe ser mayor o igual a 1."),
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2020).max(2035),
    periodStart: z.string().min(1, "Selecciona la fecha de inicio del periodo."),
    periodEnd: z.string().min(1, "Selecciona la fecha de fin del periodo."),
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
  .refine(
    (data) => {
      if (!data.periodStart || !data.periodEnd) return true;
      return data.periodStart <= data.periodEnd;
    },
    {
      message: "La fecha de fin debe ser igual o posterior a la fecha de inicio.",
      path: ["periodEnd"],
    }
  )
  .refine(
    (data) => !data.hasTravels || data.travels.length > 0,
    {
      message: "Si reportas desplazamientos, agrega al menos un registro en la tabla.",
      path: ["travels"],
    }
  );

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

export type UserProfileFormValues = z.infer<typeof userProfileFormSchema>;
export type PeriodFormValues = z.infer<typeof periodFormSchema>;
export type ObligationResponseFormValues = z.infer<
  typeof obligationResponseSchema
>;
