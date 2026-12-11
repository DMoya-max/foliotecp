import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { buildAnnexMappings } from "@/features/report/docx-generator";
import type {
  AuditHallazgo,
  GeminiActionResult,
  GeminiAuditResult,
  GeminiEvidenceResult,
  MonthlyReport,
  UserProfile,
} from "@/types";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";

function createClient(apiKey: string): GoogleGenAI {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error("Debes configurar una API Key de Google AI Studio.");
  }
  return new GoogleGenAI({ apiKey: cleanKey });
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackMsg: string): T {
  if (!rawText) {
    throw new Error(fallbackMsg);
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(fallbackMsg);
  }
}

function humanizeGeminiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|401|403/i.test(msg)) {
    return "La API Key ingresada no es válida o no tiene permisos para Gemini 2.5 Flash.";
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    return "Se alcanzó temporalmente el límite gratuito de solicitudes en Google AI Studio. Intenta en unos segundos.";
  }
  if (/fetch|network|Failed to fetch/i.test(msg)) {
    return "No hay conexión estable con Google AI Studio. Puedes continuar editando manualmente.";
  }
  return msg || "Error al comunicarse con Gemini 2.5 Flash.";
}

/**
 * Valida la API Key con un ping mínimo a gemini-2.5-flash.
 */
export async function validateGeminiApiKey(
  apiKey: string
): Promise<{ valid: boolean; error?: string }> {
  const cleanKey = apiKey.trim();
  if (cleanKey.length < 15) {
    return {
      valid: false,
      error: "La API Key parece incompleta. Verifica que la copiaste completa.",
    };
  }

  try {
    const ai = createClient(cleanKey);
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: "Responde únicamente con la palabra OK.",
      config: {
        temperature: 0,
        maxOutputTokens: 16,
      },
    });
    if (!response.text?.trim()) {
      return {
        valid: false,
        error: "Gemini no devolvió respuesta durante la verificación.",
      };
    }
    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      error: humanizeGeminiError(err),
    };
  }
}

export async function blobToBase64(
  blob: Blob
): Promise<{ data: string; mimeType: string }> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return {
    data: btoa(binary),
    mimeType: blob.type || "image/jpeg",
  };
}

const REDACTAR_ACCION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    accion_redactada: {
      type: Type.STRING,
      description:
        "Texto final en estilo técnico institucional SENA ('Se desarrolló...', 'Se ejecutó...'), conservando y complementando lo escrito por el contratista sin borrar sus ideas ni métricas.",
    },
    verbo_principal: {
      type: Type.STRING,
      description:
        "Verbo principal en pretérito (ej. 'desarrolló', 'actualizó', 'ejecutó', 'atendió', 'participó', 'aplicó').",
    },
  },
  required: ["accion_redactada", "verbo_principal"],
};

export interface RedactarAccionInput {
  apiKey: string;
  obligacionLiteral: string;
  notasCrudas: string;
  modo?: "complementar" | "generar";
  referenciaMesAnterior?: string;
}

/**
 * Agente 1 (temperature: 0.3): Si el usuario ya empezó a escribir en Acciones
 * Realizadas, conserva su borrador y lo complementa técnicamente según la
 * obligación; si está vacío, genera una base institucional SENA.
 */
export async function redactarAccionContractual(
  input: RedactarAccionInput
): Promise<GeminiActionResult> {
  try {
    const ai = createClient(input.apiKey);
    const cleanDraft = input.notasCrudas.trim();
    const modo: "complementar" | "generar" =
      input.modo ?? (cleanDraft.length > 0 ? "complementar" : "generar");

    const promptParts = [
      `MODO DE OPERACIÓN: ${modo.toUpperCase()}`,
      `OBLIGACIÓN CONTRACTUAL LITERAL (CONTEXTO TÉCNICO):\n"${input.obligacionLiteral}"`,
    ];

    if (modo === "complementar") {
      promptParts.push(
        `TEXTO QUE EL CONTRATISTA YA EMPEZÓ A ESCRIBIR (BASE OBLIGATORIA A CONSERVAR Y COMPLEMENTAR, NO REEMPLAZAR AL 100%):\n"${cleanDraft}"`
      );
    } else {
      promptParts.push(
        "CAMPO DE ACCIONES VACÍO: Genera una redacción base técnica y concreta alineada con la obligación contractual."
      );
    }

    if (input.referenciaMesAnterior?.trim()) {
      promptParts.push(
        `REFERENCIA DE ESTILO DEL MES ANTERIOR (SOLO TONO, NO COPIAR DATOS QUE CONTRADIGAN EL BORRADOR ACTUAL):\n"${input.referenciaMesAnterior.trim()}"`
      );
    }

    const systemRules =
      modo === "complementar"
        ? [
            "Eres un co-redactor técnico senior de informes de ejecución contractual del SENA (formato GCCON-F-087 V3).",
            "El contratista YA empezó a escribir en 'Acciones Realizadas'. Tu tarea es COMPLEMENTAR su texto, NUNCA reemplazarlo al 100% ni descartar lo que escribió.",
            "Reglas estrictas para COMPLEMENTAR:",
            "1. CONSERVA la estructura, frases, ideas, repositorios, herramientas, tickets y cifras exactas que el contratista ya escribió.",
            "2. Si dejó una oración inconclusa o una idea corta, continúala desde donde quedó y complétala conectándola con el alcance técnico o resultado esperado en la obligación contractual.",
            "3. Si escribió varias líneas o viñetas, respeta cada punto existente y complétalos o añade el cierre técnico faltante según la obligación, sin borrar sus aportes.",
            "4. Solo pule ortografía mínima o ajusta verbos informales (ej. 'hice X' -> 'Se desarrolló X' / 'Se ejecutó X') manteniendo intacto el contenido que escribió el usuario.",
            "5. Usa voz impersonal institucional en pasado ('Se desarrolló...', 'Se actualizó...', 'Se ejecutó...', 'Se atendieron...', 'Se participó...', 'Se aplicaron...').",
            "6. NO inventes porcentajes, números de commits ni métricas que el usuario no haya escrito. Sé directo, técnico y sin relleno.",
          ]
        : [
            "Eres un redactor técnico senior de informes de ejecución contractual del SENA (formato GCCON-F-087 V3).",
            "El campo de acciones está vacío. Genera una redacción ejecutiva, precisa y técnica siguiendo este estilo:",
            "- 'Se desarrolló la arquitectura base de servicios del módulo asignado, logrando la integración de los endpoints principales y validación de pruebas unitarias.'",
            "- 'Se actualizó la especificación OpenAPI y documentación técnica de los servicios REST implementados, validando esquemas de petición y respuesta en ambiente de pruebas.'",
            "Reglas estrictas para GENERAR:",
            "1. Usa voz impersonal institucional en tiempo pasado ('Se desarrolló...', 'Se actualizó...', 'Se ejecutó...', 'Se atendieron...', 'Se participó...', 'Se aplicaron...').",
            "2. Sé directo, técnico y concreto (1 a 2 oraciones densas). Cero relleno y PROHIBIDO inventar métricas numéricas específicas.",
          ];

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: promptParts.join("\n\n"),
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: REDACTAR_ACCION_SCHEMA,
        systemInstruction: systemRules.join("\n"),
      },
    });

    const parsed = parseJsonResponse<GeminiActionResult>(
      response.text,
      "No se pudo interpretar la respuesta JSON del Agente de Redacción."
    );
    return {
      accion_redactada: parsed.accion_redactada?.trim() || cleanDraft,
      verbo_principal: parsed.verbo_principal?.trim() || "ejecutó",
    };
  } catch (err) {
    throw new Error(humanizeGeminiError(err));
  }
}

const ANALIZAR_EVIDENCIA_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    etiqueta_tabla: {
      type: Type.STRING,
      description:
        "Etiqueta corta (máximo 75 caracteres) para la columna 'Evidencias' de la tabla de 4 columnas.",
    },
    pie_de_foto: {
      type: Type.STRING,
      description:
        "Pie de foto descriptivo e institucional (1 a 2 oraciones) para la sección ANEXOS del documento.",
    },
  },
  required: ["etiqueta_tabla", "pie_de_foto"],
};

export interface AnalizarEvidenciaInput {
  apiKey: string;
  imageBase64: string;
  mimeType: string;
  obligacionLiteral: string;
  accionRealizada: string;
  codigoAnexo: string;
}

/**
 * Agente 2 (temperature: 0.2): Analiza una imagen ya anonimizada/difuminada
 * y genera la etiqueta corta para tabla y el pie de foto del Anexo X.Y.
 */
export async function analizarEvidenciaVisual(
  input: AnalizarEvidenciaInput
): Promise<GeminiEvidenceResult> {
  try {
    const ai = createClient(input.apiKey);
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          inlineData: {
            data: input.imageBase64,
            mimeType: input.mimeType,
          },
        },
        {
          text: [
            `Código del anexo: ${input.codigoAnexo}`,
            `Obligación contractual literal: "${input.obligacionLiteral}"`,
            `Acción realizada reportada: "${input.accionRealizada || "Sin descripción aún"}"`,
            "Genera una etiqueta corta para la tabla de evidencias y un pie de foto formal para la sección de anexos.",
          ].join("\n"),
        },
      ],
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: ANALIZAR_EVIDENCIA_SCHEMA,
        systemInstruction: [
          "Eres un asistente documental del SENA para el formato GCCON-F-087 V3.",
          "Analiza la captura visual (ya anonimizada por el contratista) en relación con la obligación y la acción descrita.",
          "Reglas estrictas:",
          "1. No transcribas ni menciones cédulas, teléfonos, correos ni nombres personales visibles.",
          "2. `etiqueta_tabla` debe ser breve, clara y terminar en punto (máximo 75 caracteres), ej: 'Captura de pantalla del módulo de reportes implementado.'",
          "3. `pie_de_foto` debe describir objetivamente lo que evidencia la imagen respecto al cumplimiento de la obligación.",
        ].join("\n"),
      },
    });

    const parsed = parseJsonResponse<GeminiEvidenceResult>(
      response.text,
      "No se pudo interpretar la respuesta JSON del Agente Visual."
    );
    return {
      etiqueta_tabla:
        parsed.etiqueta_tabla?.trim() || `Soporte ${input.codigoAnexo}.`,
      pie_de_foto:
        parsed.pie_de_foto?.trim() ||
        `Evidencia documental correspondiente al ${input.codigoAnexo}.`,
    };
  } catch (err) {
    throw new Error(humanizeGeminiError(err));
  }
}

const AUDITAR_INFORME_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    aprobado: {
      type: Type.BOOLEAN,
      description:
        "true si no existen hallazgos con severidad 'error' y el informe es coherente para radicar.",
    },
    hallazgos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          obligacion_id: {
            type: Type.STRING,
            description:
              "ID exacto de la obligación afectada o 'GENERAL' si aplica al encabezado/periodo/anexos globales.",
          },
          severidad: {
            type: Type.STRING,
            format: "enum",
            enum: ["error", "warning", "info"],
            description: "Nivel de severidad del hallazgo.",
          },
          mensaje: {
            type: Type.STRING,
            description:
              "Explicación breve y accionable en español para el contratista.",
          },
        },
        required: ["obligacion_id", "severidad", "mensaje"],
      },
    },
  },
  required: ["aprobado", "hallazgos"],
};

function scrubPiiText(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[CORREO_PROTEGIDO]")
    .replace(/\b\d{1,3}(?:[.\s]?\d{3}){2,3}\b/g, "[NUMERO_PROTEGIDO]")
    .replace(/\b3\d{9}\b/g, "[TELEFONO_PROTEGIDO]");
}

export interface SanitizedAuditReportPayload {
  periodo: {
    mes: number;
    anio: number;
    fecha_inicio: string;
    fecha_fin: string;
    tiene_planilla_pila: boolean;
    tiene_desplazamientos: boolean;
    cantidad_desplazamientos: number;
    tiene_firma_digital: boolean;
  };
  obligaciones: Array<{
    obligacion_id: string;
    orden: number;
    obligacion_literal: string;
    ejecutada: boolean;
    acciones_redactadas: string;
    cantidad_anexos: number;
    codigos_anexos: string[];
    etiquetas_anexos: string[];
    anexos_con_difuminado_privacidad: number;
  }>;
}

/**
 * Sanea el informe antes de enviarlo a Gemini cumpliendo la Ley 1581 de 2012:
 * excluye cédula, lugar de expedición, nombre completo, firma, API key e imágenes binarias.
 */
export function sanitizeReportForAudit(
  profile: UserProfile,
  report: MonthlyReport
): SanitizedAuditReportPayload {
  const mappings = buildAnnexMappings(profile.obligations, report.responses);

  return {
    periodo: {
      mes: report.month,
      anio: report.year,
      fecha_inicio: report.periodStart,
      fecha_fin: report.periodEnd,
      tiene_planilla_pila: Boolean(report.socialSecurityNumber?.trim()),
      tiene_desplazamientos: report.hasTravels,
      cantidad_desplazamientos: report.hasTravels ? report.travels.length : 0,
      tiene_firma_digital: Boolean(profile.signatureBlob),
    },
    obligaciones: profile.obligations.map((ob) => {
      const resp = report.responses[ob.id];
      const executed = resp?.executed ?? true;
      const obAnnexes = mappings.filter((m) => m.obligationId === ob.id);

      return {
        obligacion_id: ob.id,
        orden: ob.order,
        obligacion_literal: scrubPiiText(ob.literal),
        ejecutada: executed,
        acciones_redactadas: executed
          ? scrubPiiText(resp?.actionsText ?? "")
          : "- Durante este periodo objeto de pago no se realizó esta actividad.",
        cantidad_anexos: executed ? obAnnexes.length : 0,
        codigos_anexos: executed ? obAnnexes.map((a) => a.annexCode) : [],
        etiquetas_anexos: executed
          ? obAnnexes.map((a) => scrubPiiText(a.evidence.label || ""))
          : [],
        anexos_con_difuminado_privacidad: executed
          ? obAnnexes.filter((a) => a.evidence.hasPrivacyBlur).length
          : 0,
      };
    }),
  };
}

/**
 * Agente 3 (temperature: 0.1): Audita coherencia semántica, tiempos verbales
 * (primera persona singular / pasado), anexos faltantes y privacidad antes de exportar.
 */
export async function auditarInformeAntesDeExportar(input: {
  apiKey: string;
  profile: UserProfile;
  report: MonthlyReport;
}): Promise<GeminiAuditResult> {
  try {
    const ai = createClient(input.apiKey);
    const sanitized = sanitizeReportForAudit(input.profile, input.report);

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        "Audita el siguiente informe contractual saneado (formato SENA GCCON-F-087 V3):",
        JSON.stringify(sanitized, null, 2),
      ].join("\n\n"),
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: AUDITAR_INFORME_SCHEMA,
        systemInstruction: [
          "Eres un auditor contractual del SENA especializado en el formato GCCON-F-087 V3.",
          "Revisa únicamente el JSON saneado (sin datos personales por Ley 1581 de 2012) y evalúa:",
          "1. Coherencia semántica entre cada `obligacion_literal` y `acciones_redactadas`.",
          "2. Tiempo verbal: las acciones ejecutadas deben estar redactadas en tiempo pasado institucional (ej. 'Se desarrolló...', 'Se ejecutó...', 'Se actualizó...' o pasado formal), evitando infinitivos sueltos como 'Realizar', 'Apoyar'.",
          "3. Obligaciones ejecutadas sin acciones suficientes (<15 chars) o sin anexos de evidencia (marcar falta de anexos como 'warning' si la acción es clara, o 'error' si falta acción).",
          "4. Obligaciones marcadas como `ejecutada: false` deben tener 0 anexos.",
          "5. Si `tiene_firma_digital` es false o `tiene_planilla_pila` es false, reporta 'error' en `obligacion_id: 'GENERAL'`.",
          "6. Si todo es coherente y no hay errores críticos, devuelve `aprobado: true` y un resumen 'info' si aplica.",
        ].join("\n"),
      },
    });

    const parsed = parseJsonResponse<GeminiAuditResult>(
      response.text,
      "No se pudo interpretar la respuesta JSON del Agente Auditor."
    );

    const normalizedHallazgos: AuditHallazgo[] = Array.isArray(parsed.hallazgos)
      ? parsed.hallazgos.map((h) => ({
          obligacion_id: h.obligacion_id || "GENERAL",
          severidad:
            h.severidad === "error" ||
            h.severidad === "warning" ||
            h.severidad === "info"
              ? h.severidad
              : "info",
          mensaje: h.mensaje || "",
        }))
      : [];

    const hasErrors = normalizedHallazgos.some((h) => h.severidad === "error");

    return {
      aprobado: Boolean(parsed.aprobado) && !hasErrors,
      hallazgos: normalizedHallazgos,
    };
  } catch (err) {
    throw new Error(humanizeGeminiError(err));
  }
}
