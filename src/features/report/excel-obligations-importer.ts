import * as XLSX from "xlsx";

export interface ParsedExcelObligationItem {
  literal: string;
  actionsText?: string;
}

export interface ExcelImportResult {
  sheetName: string;
  fileName: string;
  items: ParsedExcelObligationItem[];
  hasActionsColumn: boolean;
}

const OBLIGATION_HEADER_KEYWORDS = [
  "obligacion",
  "obligaciones",
  "actividad",
  "actividades",
  "clausula",
  "clausulas",
  "descripcion",
  "responsabilidad",
  "responsabilidades",
];

const ACTION_HEADER_KEYWORDS = [
  "accion",
  "acciones",
  "ejecucion",
  "actividades realizadas",
  "avance",
  "resultado",
];

const AUXILIARY_HEADER_KEYWORDS = [
  "numero",
  "nro",
  "no",
  "n°",
  "item",
  "#",
  "orden",
  "id",
];

const PURE_INDEX_REGEX = /^(?:n[°ºo.]?\s*)?\d+[.)\-:\s]*$/i;

function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function cleanCellText(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  return String(raw)
    .replace(/\r\n/g, " ")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function matchesAnyKeyword(normalized: string, keywords: string[]): boolean {
  if (!normalized) return false;
  return keywords.some(
    (kw) => normalized === kw || normalized.includes(kw)
  );
}

function isRepeatedHeaderCell(cleaned: string): boolean {
  const norm = normalizeText(cleaned);
  if (!norm || norm.length > 48) return false;
  if (
    AUXILIARY_HEADER_KEYWORDS.includes(norm) ||
    OBLIGATION_HEADER_KEYWORDS.some(
      (kw) => norm === kw || norm === `${kw} contractual` || norm === `${kw} contractuales`
    ) ||
    ACTION_HEADER_KEYWORDS.some((kw) => norm === kw || norm === `${kw} realizadas`)
  ) {
    return true;
  }
  return false;
}

function isPureNumberOrIndex(cleaned: string): boolean {
  return PURE_INDEX_REGEX.test(cleaned);
}

/**
 * Extrae obligaciones contractuales desde una matriz 2D (filas de hoja Excel/CSV).
 * Exportada también para facilitar pruebas unitarias sin depender del DOM.
 */
export function extractObligationsFromRows(
  rows: unknown[][],
  meta: { sheetName: string; fileName: string }
): ExcelImportResult {
  const normalizedRows = rows.map((row) =>
    Array.isArray(row) ? row.map(cleanCellText) : []
  );

  // 1. Buscar fila de encabezado en las primeras 10 filas no vacías
  let headerRowIdx = -1;
  let obligationCol = -1;
  let actionsCol = -1;

  let inspectedNonEmpty = 0;
  for (let r = 0; r < normalizedRows.length && inspectedNonEmpty < 10; r++) {
    const row = normalizedRows[r];
    if (!row.some((cell) => cell.length > 0)) continue;
    inspectedNonEmpty++;

    let foundObCol = -1;
    let foundActCol = -1;

    for (let c = 0; c < row.length; c++) {
      const norm = normalizeText(row[c]);
      if (!norm || norm.length > 60) continue;

      if (
        foundObCol === -1 &&
        matchesAnyKeyword(norm, OBLIGATION_HEADER_KEYWORDS) &&
        !matchesAnyKeyword(norm, ACTION_HEADER_KEYWORDS)
      ) {
        foundObCol = c;
      } else if (
        foundActCol === -1 &&
        matchesAnyKeyword(norm, ACTION_HEADER_KEYWORDS)
      ) {
        foundActCol = c;
      }
    }

    if (foundObCol !== -1) {
      headerRowIdx = r;
      obligationCol = foundObCol;
      actionsCol = foundActCol !== foundObCol ? foundActCol : -1;
      break;
    }
  }

  // 2. Si no hay encabezado explícito, detectar la columna con textos descriptivos largos
  if (obligationCol === -1) {
    const maxCols = normalizedRows.reduce(
      (max, row) => Math.max(max, row.length),
      0
    );

    let bestCol = -1;
    let bestScore = -1;

    for (let c = 0; c < maxCols; c++) {
      let validCount = 0;
      let totalChars = 0;

      for (const row of normalizedRows) {
        const text = row[c] ?? "";
        if (!text || isPureNumberOrIndex(text) || isRepeatedHeaderCell(text)) {
          continue;
        }
        if (text.length >= 8) {
          validCount++;
          totalChars += text.length;
        }
      }

      if (validCount === 0) continue;
      const avgChars = totalChars / validCount;
      // Priorizar columnas con más filas descriptivas y textos más largos (típico de obligaciones)
      const score = validCount * 100 + avgChars;
      if (score > bestScore) {
        bestScore = score;
        bestCol = c;
      }
    }

    obligationCol = bestCol;
  }

  if (obligationCol === -1) {
    throw new Error(
      "No se encontraron obligaciones válidas en el archivo. Verifica que contenga una columna con el texto descriptivo de las obligaciones contractuales."
    );
  }

  // 3. Recolectar filas limpias
  const startRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  const items: ParsedExcelObligationItem[] = [];

  for (let r = startRow; r < normalizedRows.length; r++) {
    const row = normalizedRows[r];
    const literal = row[obligationCol] ?? "";

    if (!literal) continue;
    if (isPureNumberOrIndex(literal)) continue;
    if (isRepeatedHeaderCell(literal)) continue;
    if (literal.length < 6) continue;

    const rawAction =
      actionsCol >= 0 ? row[actionsCol] ?? "" : "";
    const actionsText =
      rawAction &&
      !isPureNumberOrIndex(rawAction) &&
      !isRepeatedHeaderCell(rawAction)
        ? rawAction
        : undefined;

    items.push({ literal, actionsText });
  }

  if (items.length === 0) {
    throw new Error(
      "El archivo no contiene filas con obligaciones válidas. Asegúrate de llenar al menos una obligación en la columna correspondiente."
    );
  }

  return {
    sheetName: meta.sheetName,
    fileName: meta.fileName,
    items,
    hasActionsColumn:
      actionsCol >= 0 && items.some((it) => Boolean(it.actionsText)),
  };
}

/**
 * Lee un archivo .xlsx, .xls o .csv 100% en el navegador (client-side)
 * y extrae las obligaciones contractuales de la primera hoja activa.
 */
export async function parseExcelObligationsFile(
  file: File
): Promise<ExcelImportResult> {
  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith(".csv");

  let workbook: XLSX.WorkBook;
  try {
    if (isCsv) {
      const text = await file.text();
      workbook = XLSX.read(text, { type: "string" });
    } else {
      const buffer = await file.arrayBuffer();
      workbook = XLSX.read(buffer, { type: "array" });
    }
  } catch {
    throw new Error(
      "No se pudo leer el archivo de Excel/CSV. Verifica que no esté dañado ni protegido con contraseña."
    );
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("El libro de Excel no contiene ninguna hoja visible.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) {
    throw new Error("No se pudo acceder a la primera hoja del archivo.");
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  return extractObligationsFromRows(rows, {
    sheetName: firstSheetName,
    fileName: file.name,
  });
}

/**
 * Genera y descarga al instante una plantilla oficial de ejemplo
 * (Plantilla_Obligaciones_FolioTec.xlsx) 100% en el navegador.
 */
export function downloadExcelObligationsTemplate(): void {
  const worksheetData = [
    ["Numero", "Obligacion Contractual"],
    [
      1,
      "Apoyar el diseño, desarrollo y mantenimiento de los sistemas de información y herramientas tecnológicas asignadas al centro de formación.",
    ],
    [
      2,
      "Elaborar y entregar informes técnicos, actas de seguimiento y evidencias documentales de las actividades ejecutadas durante el periodo.",
    ],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  worksheet["!cols"] = [{ wch: 10 }, { wch: 96 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Obligaciones");
  XLSX.writeFile(workbook, "Plantilla_Obligaciones_FolioTec.xlsx");
}
