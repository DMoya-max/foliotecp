import PizZip from "pizzip";
import { XMLParser } from "fast-xml-parser";
import { INACTIVITY_STANDARD_TEXT } from "@/lib/validators/informeSchema";
import type { Obligation, ParsedPreviousReport } from "@/types";

type XmlNode = Record<string, unknown>;

const xmlParser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  trimValues: false,
  parseTagValue: false,
});

function extractTextFromNodes(nodes: unknown): string {
  if (!Array.isArray(nodes)) return "";
  let out = "";

  for (const item of nodes) {
    if (!item || typeof item !== "object") continue;
    const node = item as XmlNode;

    if ("#text" in node && typeof node["#text"] === "string") {
      out += node["#text"];
      continue;
    }

    for (const [tag, children] of Object.entries(node)) {
      if (tag === ":@") continue;
      if (tag === "w:tab") {
        out += " ";
      } else if (tag === "w:br" || tag === "w:cr") {
        out += "\n";
      } else if (tag === "w:p") {
        const inner = extractTextFromNodes(children);
        if (inner.trim().length > 0) {
          out += `${inner}\n`;
        }
      } else {
        out += extractTextFromNodes(children);
      }
    }
  }

  return out;
}

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function collectTables(nodes: unknown, acc: XmlNode[][] = []): XmlNode[][] {
  if (!Array.isArray(nodes)) return acc;
  for (const item of nodes) {
    if (!item || typeof item !== "object") continue;
    const node = item as XmlNode;
    if ("w:tbl" in node && Array.isArray(node["w:tbl"])) {
      acc.push(node["w:tbl"] as XmlNode[]);
    }
    for (const [tag, children] of Object.entries(node)) {
      if (tag !== ":@" && Array.isArray(children)) {
        collectTables(children, acc);
      }
    }
  }
  return acc;
}

function getDirectChildren(nodes: XmlNode[], tagName: string): XmlNode[][] {
  const result: XmlNode[][] = [];
  for (const node of nodes) {
    if (tagName in node && Array.isArray(node[tagName])) {
      result.push(node[tagName] as XmlNode[]);
    }
  }
  return result;
}

function extractField(text: string, patterns: RegExp[]): string | undefined {
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return undefined;
}

function isInactivityAction(text: string): boolean {
  const lower = text.toLowerCase().trim();
  if (!lower) return true;
  if (lower === INACTIVITY_STANDARD_TEXT.toLowerCase()) return true;
  return (
    lower.includes("no se realizó esta actividad") ||
    lower.includes("no aplica en este periodo")
  );
}

function extractObligationsAndActionsFromAst(ast: XmlNode[]): {
  obligations: Obligation[];
  referenceActions: Record<number, string>;
} {
  const tables = collectTables(ast);

  for (const tbl of tables) {
    const tblText = normalizeWhitespace(extractTextFromNodes(tbl));
    if (
      !/obligaciones/i.test(tblText) ||
      !/acciones\s+realizadas/i.test(tblText)
    ) {
      continue;
    }

    const obligations: Obligation[] = [];
    const referenceActions: Record<number, string> = {};
    const rows = getDirectChildren(tbl, "w:tr");

    for (const row of rows) {
      const cells = getDirectChildren(row, "w:tc");
      if (cells.length < 2) continue;

      const numRaw = normalizeWhitespace(extractTextFromNodes(cells[0])).replace(
        /[^\d]/g,
        ""
      );
      const obText = normalizeWhitespace(extractTextFromNodes(cells[1])).replace(
        /\n+/g,
        " "
      );
      const actionsRaw = cells[2]
        ? normalizeWhitespace(extractTextFromNodes(cells[2]))
        : "";

      if (numRaw && obText.length >= 15 && !/^obligaciones$/i.test(obText)) {
        const order = Number(numRaw);
        if (
          Number.isInteger(order) &&
          order > 0 &&
          !obligations.some((o) => o.literal === obText)
        ) {
          obligations.push({
            id: `ob-parsed-${obligations.length + 1}`,
            order,
            literal: obText,
          });
          if (actionsRaw && !isInactivityAction(actionsRaw)) {
            referenceActions[order] = actionsRaw;
          }
        }
      }
    }

    if (obligations.length > 0) {
      return {
        obligations: obligations.slice(0, 40),
        referenceActions,
      };
    }
  }

  return { obligations: [], referenceActions: {} };
}

function extractObligationsFromText(text: string): Obligation[] {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 20);

  const found: Obligation[] = [];
  const numberedRegex = /^(\d{1,2})[.)\-]\s+(.{20,})$/;

  for (const line of lines) {
    const match = line.match(numberedRegex);
    if (match) {
      const literal = match[2].trim();
      if (!found.some((o) => o.literal === literal)) {
        found.push({
          id: `ob-parsed-${found.length + 1}`,
          order: found.length + 1,
          literal,
        });
      }
    }
  }

  return found.slice(0, 30);
}

/**
 * Lee un buffer .docx usando PizZip + fast-xml-parser y extrae los metadatos
 * del encabezado GCCON-F-087 V3, el listado literal de obligaciones y las
 * acciones de referencia del último informe.
 */
export function parseDocxBuffer(buffer: Buffer): ParsedPreviousReport {
  const zip = new PizZip(buffer);
  const documentXml = zip.file("word/document.xml")?.asText();

  if (!documentXml) {
    throw new Error("El archivo .docx no contiene word/document.xml.");
  }

  const ast = xmlParser.parse(documentXml) as XmlNode[];
  const plainText = normalizeWhitespace(extractTextFromNodes(ast));
  const lines = plainText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let supervisorNameFromLetter: string | undefined;
  let supervisorRoleFromLetter: string | undefined;
  let trainingCenterFromLetter: string | undefined;
  let cityFromLetter: string | undefined;

  const senorIdx = lines.findIndex((l) => /^Se[ñn]or(?:\(a\))?$/i.test(l));
  if (senorIdx >= 0) {
    supervisorNameFromLetter = lines[senorIdx + 1];
    const supLineIdx = lines.findIndex(
      (l, idx) => idx > senorIdx && idx <= senorIdx + 4 && /Supervisor/i.test(l)
    );
    if (supLineIdx >= 0) {
      supervisorRoleFromLetter = lines[supLineIdx + 1];
      trainingCenterFromLetter = lines[supLineIdx + 2];
      cityFromLetter = lines[supLineIdx + 3];
    }
  }

  const cityFromDate = extractField(plainText, [
    /(?:^|\n)([A-ZÁÉÍÓÚÑ][a-záéíóúñ\s]{2,35}),\s+\d{1,2}\s+de\s+[a-záéíóúñ]+\s+de\s+\d{4}/,
  ]);

  const presentationMatch = plainText.match(
    /([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s]{5,75}),\s+identificad[oa]\s+con\s+la\s+c[ée]dula\s+de\s+ciudadan[íi]a\s+(?:nro\.?|n[°o.]?)\s*([0-9.\-]+)\s+de\s+([^,\n]{3,50})/i
  );

  const contractYearMatch = extractField(plainText, [
    /del\s+a[ñn]o\s+(20\d{2})/i,
    /Referencia:[^\n]+(20\d{2})/i,
  ]);

  const pilaMatch = plainText.match(
    /planilla\s+de\s+seguridad\s+social\s+y\s+parafiscal\s+(?:nro\.?|n[°o.]?)\s*([A-Z0-9.\-_]{3,30})\s+de\s+([^\n]+?)\s+referente\s+al\s+mes/i
  );

  const { obligations: tableObligations, referenceActions } =
    extractObligationsAndActionsFromAst(ast);
  const obligations =
    tableObligations.length > 0
      ? tableObligations
      : extractObligationsFromText(plainText);

  return {
    fullName:
      presentationMatch?.[1]?.trim() ||
      extractField(plainText, [
        /CONTRATISTA[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{5,80})/i,
        /NOMBRE(?:S)?\s+Y\s+APELLIDO(?:S)?[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{5,80})/i,
      ]),
    documentId:
      presentationMatch?.[2]?.trim() ||
      extractField(plainText, [
        /(?:C\.?C\.?|C[EÉ]DULA|IDENTIFICACI[OÓ]N)[:\s#No.]+([0-9.\-]{5,20})/i,
      ]),
    documentIssuePlace: presentationMatch?.[3]?.trim(),
    city: cityFromDate || cityFromLetter,
    contractNumber: extractField(plainText, [
      /contrato\s+(?:nro\.?|n[°o.]*|n[uú]mero)?\s*[:\s]*([A-Z0-9.\-/]{4,35})/i,
      /Referencia:\s*([A-Z0-9.\-/]{4,35})/i,
    ]),
    contractYear: contractYearMatch ? Number(contractYearMatch) : undefined,
    supervisorName:
      supervisorNameFromLetter ||
      extractField(plainText, [
        /SUPERVISOR[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{5,80})/i,
      ]),
    supervisorRole: supervisorRoleFromLetter,
    trainingCenter:
      trainingCenterFromLetter ||
      extractField(plainText, [
        /CENTRO\s+DE\s+FORMACI[OÓ]N[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s\-]{3,90})/i,
        /(Centro\s+de\s+[^\n]{5,90})/i,
      ]),
    regional: extractField(plainText, [
      /REGIONAL[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s\-]{3,60})/i,
    ]),
    paymentTermsText: extractField(plainText, [
      /Valor\s+y\s+forma\s+de\s+Pago:\s*([^\n]+)/i,
    ]),
    contractTermText: extractField(plainText, [/Plazo:\s*([^\n]+)/i]),
    contractObject: extractField(plainText, [/Objeto:\s*([^\n]+)/i]),
    socialSecurityNumber: pilaMatch?.[1]?.trim(),
    socialSecurityOperator: pilaMatch?.[2]?.trim(),
    obligations,
    referenceActions,
  };
}
