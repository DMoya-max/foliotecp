import { NextResponse } from "next/server";

export const runtime = "nodejs";

interface NormalizePayload {
  action: "normalize";
  draftText: string;
  obligationOrder?: number;
}

interface AuditPayload {
  action: "audit";
  summary: {
    hasProfile: boolean;
    hasSignature: boolean;
    hasSocialSecurity: boolean;
    executedCount: number;
    notApplicableCount: number;
    emptyExecutedCount: number;
    totalEvidences: number;
    blurredEvidences: number;
  };
}

type AiRequestBody = NormalizePayload | AuditPayload;

/**
 * Normaliza un borrador informal a redacción contractual institucional SENA
 * en primera persona y tiempo pasado, sin alterar jamás la obligación literal.
 */
function normalizeContractualText(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";

  const replacements: Array<[RegExp, string]> = [
    [/\bse realiz[oó]\b/gi, "Realicé"],
    [/\bse elabor[oó]\b/gi, "Elaboré"],
    [/\bse ejecut[oó]\b/gi, "Ejecuté"],
    [/\bse apoy[oó]\b/gi, "Apoyé"],
    [/\bse particip[oó]\b/gi, "Participé"],
    [/\bse revis[oó]\b/gi, "Revisé"],
    [/\bse gestion[oó]\b/gi, "Gestioné"],
    [/\bse entreg[oó]\b/gi, "Entregué"],
    [/\bse asist[ií][oó]?\b/gi, "Asistí"],
    [/\bhice\b/gi, "Ejecuté"],
    [/\bhicimos\b/gi, "Ejecuté en articulación con el equipo"],
    [/\brealizando\b/gi, "realicé"],
    [/\bapoyando\b/gi, "apoyé"],
    [/\belaborando\b/gi, "elaboré"],
    [/\brevisando\b/gi, "revisé"],
    [/\bgestionando\b/gi, "gestioné"],
    [/\bcoordinando\b/gi, "coordiné"],
  ];

  let normalized = cleaned;
  for (const [pattern, replacement] of replacements) {
    normalized = normalized.replace(pattern, replacement);
  }

  // Capitalizar primera letra y asegurar cierre con punto final
  normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  if (!/[.!?]$/.test(normalized)) {
    normalized += ".";
  }

  // Asegurar redacción en primera persona si empieza con infinitivo común
  const infinitiveMap: Record<string, string> = {
    Apoyar: "Apoyé",
    Realizar: "Realicé",
    Elaborar: "Elaboré",
    Revisar: "Revisé",
    Gestionar: "Gestioné",
    Participar: "Participé",
    Coordinar: "Coordiné",
    Entregar: "Entregué",
    Ejecutar: "Ejecuté",
    Asistir: "Asistí",
    Presentar: "Presenté",
    Actualizar: "Actualicé",
    Acompañar: "Acompañé",
    Documentar: "Documenté",
  };

  const firstWord = normalized.split(" ")[0];
  if (firstWord && infinitiveMap[firstWord]) {
    normalized =
      infinitiveMap[firstWord] + normalized.slice(firstWord.length);
  }

  return normalized;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AiRequestBody;

    if (body.action === "normalize") {
      const normalizedText = normalizeContractualText(body.draftText ?? "");
      return NextResponse.json({
        normalizedText,
        mode: "contractual-past-first-person",
      });
    }

    if (body.action === "audit") {
      const s = body.summary;
      const observations: string[] = [];

      if (!s.hasProfile) {
        observations.push(
          "Falta completar los datos del perfil contractual en el Paso 1."
        );
      }
      if (!s.hasSignature) {
        observations.push(
          "El informe no cuenta con firma digital del contratista."
        );
      }
      if (!s.hasSocialSecurity) {
        observations.push(
          "Verifica el número de planilla PILA y los datos de seguridad social en el Paso 2."
        );
      }
      if (s.emptyExecutedCount > 0) {
        observations.push(
          `Hay ${s.emptyExecutedCount} obligación(es) marcada(s) como ejecutada(s) sin descripción suficiente de acciones.`
        );
      }
      if (s.totalEvidences > 0 && s.blurredEvidences === 0) {
        observations.push(
          "Recomendación Ley 1581: revisa si alguna evidencia fotográfica o captura contiene cédulas, teléfonos o correos que deban difuminarse."
        );
      }
      if (observations.length === 0) {
        observations.push(
          "Coherencia documental verificada: el informe GCCON-F-087 V3 está listo para exportación oficial."
        );
      }

      return NextResponse.json({
        passed:
          s.hasProfile &&
          s.hasSignature &&
          s.hasSocialSecurity &&
          s.emptyExecutedCount === 0,
        observations,
      });
    }

    return NextResponse.json(
      { error: "Acción no soportada." },
      { status: 400 }
    );
  } catch (error) {
    console.error("[/api/ai] Error procesando solicitud:", error);
    return NextResponse.json(
      { error: "No se pudo procesar la solicitud de asistencia." },
      { status: 500 }
    );
  }
}
