import { NextResponse } from "next/server";
import PizZip from "pizzip";
import type { Obligation, ParsedPreviousReport } from "@/types";

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function stripXmlTags(xml: string): string {
  return decodeXmlEntities(
    xml
      .replace(/<w:p[^>]*>/g, "\n")
      .replace(/<w:tab[^>]*\/>/g, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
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

function extractObligationsFromTables(documentXml: string): Obligation[] {
  const obligations: Obligation[] = [];
  const tableRegex = /<w:tbl[\s\S]*?<\/w:tbl>/g;
  const tables = documentXml.match(tableRegex) ?? [];

  for (const tbl of tables) {
    const plainTbl = stripXmlTags(tbl);
    if (
      !/obligaciones/i.test(plainTbl) ||
      !/acciones\s+realizadas/i.test(plainTbl)
    ) {
      continue;
    }

    const rowRegex = /<w:tr[\s\S]*?<\/w:tr>/g;
    const rows = tbl.match(rowRegex) ?? [];

    for (const row of rows) {
      const cellRegex = /<w:tc[\s\S]*?<\/w:tc>/g;
      const cells = row.match(cellRegex) ?? [];
      if (cells.length < 2) continue;

      const firstCell = cells[0] ?? "";
      const secondCell = cells[1] ?? "";
      const numText = stripXmlTags(firstCell).replace(/[^\d]/g, "");
      const obText = stripXmlTags(secondCell).replace(/\n+/g, " ").trim();

      if (numText && obText.length >= 15 && !/^obligaciones$/i.test(obText)) {
        const order = Number(numText);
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
        }
      }
    }

    if (obligations.length > 0) {
      return obligations.slice(0, 30);
    }
  }

  return [];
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

  return found.slice(0, 25);
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Adjunta un archivo .docx válido." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const zip = new PizZip(buffer);
    const documentXml = zip.file("word/document.xml")?.asText();

    if (!documentXml) {
      return NextResponse.json(
        { error: "El archivo .docx no contiene word/document.xml." },
        { status: 400 }
      );
    }

    const plainText = stripXmlTags(documentXml);
    const lines = plainText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    // Extraer bloque destinatario (Señor(a) / Nombre / Supervisor contrato / Cargo / Centro / Ciudad)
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

    // Extraer ciudad desde "Medellín, 17 de noviembre de 2026"
    const cityFromDate = extractField(plainText, [
      /\n([A-ZÁÉÍÓÚÑ][a-záéíóúñ\s]{2,35}),\s+\d{1,2}\s+de\s+[a-záéíóúñ]+\s+de\s+\d{4}/,
    ]);

    // Extraer nombre, cédula y lugar de expedición del párrafo de presentación
    const presentationMatch = plainText.match(
      /([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s]{5,75}),\s+identificad[oa]\s+con\s+la\s+c[ée]dula\s+de\s+ciudadan[íi]a\s+(?:nro\.?|n[°o.]?)\s*([0-9.\-]+)\s+de\s+([^,\n]{3,50})/i
    );

    const contractYearMatch = extractField(plainText, [
      /del\s+a[ñn]o\s+(20\d{2})/i,
      /Referencia:[^\n]+(20\d{2})/i,
    ]);

    const tableObligations = extractObligationsFromTables(documentXml);
    const obligations =
      tableObligations.length > 0
        ? tableObligations
        : extractObligationsFromText(plainText);

    const parsed: ParsedPreviousReport = {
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
      contractTermText: extractField(plainText, [
        /Plazo:\s*([^\n]+)/i,
      ]),
      contractObject: extractField(plainText, [
        /Objeto:\s*([^\n]+)/i,
      ]),
      obligations,
    };

    return NextResponse.json({
      parsed,
      extractedCount: parsed.obligations.length,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "No se pudo leer el archivo .docx. Verifica que no esté corrupto o protegido con contraseña.",
      },
      { status: 422 }
    );
  }
}
