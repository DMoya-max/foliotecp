import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import ImageModule from "docxtemplater-image-module-free";
import {
  normalizeSignatureBuffer,
  processAnnexImages,
  type ProcessedImageResult,
} from "@/lib/docx/imageProcessor";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  INACTIVITY_STANDARD_TEXT,
  MAX_IMAGE_SIZE_BYTES,
  MAX_SIGNATURE_SIZE_BYTES,
  generarInformePayloadSchema,
  validateUploadedFile,
  type GenerarInformePayload,
} from "@/lib/validators/informeSchema";

export const runtime = "nodejs";
export const maxDuration = 60;

const execFileAsync = promisify(execFile);

const SPANISH_MONTHS_LOWER = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function formatSpanishDateLong(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  return `${match[3]} de ${SPANISH_MONTHS_LOWER[monthIdx]} de ${year}`;
}

function formatSpanishDayMonth(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  return `${match[3]} de ${SPANISH_MONTHS_LOWER[monthIdx]}`;
}

function formatActionBulletsText(rawText: string): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return "- Sin registro de actividades en el periodo.";
  }

  return lines
    .map((line) =>
      /^[-•*]\s*/.test(line)
        ? `- ${line.replace(/^[-•*]\s*/, "")}`
        : `- ${line}`
    )
    .join("\n");
}

async function loadMasterTemplate(): Promise<Buffer> {
  try {
    return await fs.readFile(
      path.join(process.cwd(), "src", "templates", "GCCON-F-087-V3-master.docx")
    );
  } catch {
    return await fs.readFile(
      path.join(
        process.cwd(),
        "public",
        "templates",
        "GCCON-F-087-V3-master.docx"
      )
    );
  }
}

async function tryConvertDocxToPdf(docxBuffer: Buffer): Promise<Buffer | null> {
  let tmpDir: string | null = null;
  try {
    await execFileAsync("soffice", ["--version"], { timeout: 3000 });
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "foliotec-pdf-"));
    const docxPath = path.join(tmpDir, "informe.docx");
    const pdfPath = path.join(tmpDir, "informe.pdf");

    await fs.writeFile(docxPath, docxBuffer);
    await execFileAsync(
      "soffice",
      ["--headless", "--convert-to", "pdf", "--outdir", tmpDir, docxPath],
      { timeout: 30000 }
    );

    return await fs.readFile(pdfPath);
  } catch {
    return null;
  } finally {
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

function sanitizeDownloadPart(raw: string, fallback: string): string {
  const clean = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]/g, "");
  return clean || fallback;
}

function buildOutputFilename(
  payload: GenerarInformePayload,
  ext: "docx" | "pdf"
): string {
  const cleanDoc =
    payload.profile.documentId.replace(/[^\d]/g, "") || "SENA";
  const lastWord =
    payload.profile.fullName.trim().split(/\s+/).slice(-1)[0] || "Contratista";
  const cleanLast = sanitizeDownloadPart(lastWord, "Contratista");
  const mm = String(payload.report.month).padStart(2, "0");
  return `GC_${cleanDoc}_${payload.report.year}.${mm}_${cleanLast}_GCCON-F-087-V3.${ext}`;
}

function applyClassificationToDocumentXml(
  documentXml: string,
  clasificacion: "PUBLICA" | "PUBLICA_CLASIFICADA" | "PUBLICA_RESERVADA",
  fontFamily = "Calibri",
  halfPoints = 22
): string {
  const tableRegex = /<w:tbl[\s\S]*?<\/w:tbl>/;
  const tableMatch = documentXml.match(tableRegex);
  if (!tableMatch) return documentXml;

  const tbl = tableMatch[0];
  if (!/CLASIFICACI[OÓ]N/i.test(tbl)) return documentXml;

  const rowRegex = /<w:tr[\s\S]*?<\/w:tr>/g;
  const rows = tbl.match(rowRegex);
  if (!rows || rows.length < 2) return documentXml;

  const targetRow = rows[1];
  const cellRegex = /<w:tc[\s\S]*?<\/w:tc>/g;
  const cells = targetRow.match(cellRegex);
  if (!cells || cells.length < 6) return documentXml;

  const markMap: Record<number, string> = {
    1: clasificacion === "PUBLICA" ? "x" : "",
    3: clasificacion === "PUBLICA_CLASIFICADA" ? "x" : "",
    5: clasificacion === "PUBLICA_RESERVADA" ? "x" : "",
  };

  let cellIdx = 0;
  const updatedRow = targetRow.replace(cellRegex, (cellXml) => {
    const idx = cellIdx++;
    if (!(idx in markMap)) return cellXml;
    const mark = markMap[idx];
    const tcPrMatch = cellXml.match(/<w:tcPr[\s\S]*?<\/w:tcPr>/);
    const tcPr = tcPrMatch ? tcPrMatch[0] : "";
    const runXml = mark
      ? `<w:r><w:rPr><w:rFonts w:ascii="${fontFamily}" w:hAnsi="${fontFamily}" w:cs="${fontFamily}"/><w:b/><w:sz w:val="${halfPoints}"/><w:szCs w:val="${halfPoints}"/></w:rPr><w:t>${mark}</w:t></w:r>`
      : "";
    return `<w:tc>${tcPr}<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${runXml}</w:p></w:tc>`;
  });

  const updatedTbl = tbl.replace(targetRow, updatedRow);
  return documentXml.replace(tbl, updatedTbl);
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let rawPayload: unknown;
    let signatureBuffer: Buffer | null = null;
    const fileBuffers = new Map<string, Buffer>();

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const payloadEntry = formData.get("payload");

      if (typeof payloadEntry !== "string") {
        return NextResponse.json(
          { error: "Falta el campo JSON 'payload' en la solicitud." },
          { status: 400 }
        );
      }

      try {
        rawPayload = JSON.parse(payloadEntry);
      } catch {
        return NextResponse.json(
          { error: "El campo 'payload' no contiene JSON válido." },
          { status: 400 }
        );
      }

      const firmaEntry = formData.get("firma");
      if (firmaEntry instanceof File && firmaEntry.size > 0) {
        const check = validateUploadedFile(firmaEntry, {
          allowedMimes: ALLOWED_IMAGE_MIME_TYPES,
          allowedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
          maxBytes: MAX_SIGNATURE_SIZE_BYTES,
          label: "archivo de firma",
        });
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        signatureBuffer = Buffer.from(await firmaEntry.arrayBuffer());
      }

      for (const [key, value] of formData.entries()) {
        if (key === "payload" || key === "firma") continue;
        if (value instanceof File && value.size > 0) {
          const check = validateUploadedFile(value, {
            allowedMimes: ALLOWED_IMAGE_MIME_TYPES,
            allowedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
            maxBytes: MAX_IMAGE_SIZE_BYTES,
            label: `imagen (${key})`,
          });
          if (!check.valid) {
            return NextResponse.json({ error: check.error }, { status: 400 });
          }
          fileBuffers.set(key, Buffer.from(await value.arrayBuffer()));
        }
      }
    } else {
      const body = (await request.json()) as {
        payload?: unknown;
        firmaBase64?: string;
        imagesBase64?: Record<string, string>;
      };
      rawPayload = body.payload ?? body;
      if (typeof body.firmaBase64 === "string" && body.firmaBase64.trim()) {
        signatureBuffer = Buffer.from(body.firmaBase64, "base64");
      }
      if (body.imagesBase64 && typeof body.imagesBase64 === "object") {
        for (const [k, b64] of Object.entries(body.imagesBase64)) {
          if (typeof b64 === "string" && b64.trim()) {
            fileBuffers.set(k, Buffer.from(b64, "base64"));
          }
        }
      }
    }

    const parsedResult = generarInformePayloadSchema.safeParse(rawPayload);
    if (!parsedResult.success) {
      return NextResponse.json(
        {
          error:
            parsedResult.error.issues[0]?.message ||
            "Datos del informe inválidos.",
          issues: parsedResult.error.issues,
        },
        { status: 400 }
      );
    }

    const payload = parsedResult.data;

    if (payload.requireSignature && payload.hasSignature && !signatureBuffer) {
      return NextResponse.json(
        {
          error:
            "Se indicó firma presente pero no se recibió el archivo PNG de la firma.",
        },
        { status: 400 }
      );
    }

    const imageAssets = new Map<string, ProcessedImageResult>();

    if (signatureBuffer) {
      const normSig = await normalizeSignatureBuffer(signatureBuffer, 150);
      imageAssets.set("signature", normSig);
    }

    const annexEntries: Array<{
      codigo: string;
      imagen: string;
      pie_de_foto: string;
    }> = [];

    for (const ob of payload.obligations) {
      if (!ob.executed) continue;

      for (const anx of ob.annexes) {
        const capBuffers: Buffer[] = [];
        for (const cap of anx.captures) {
          const buf = fileBuffers.get(cap.fileKey);
          if (!buf) {
            return NextResponse.json(
              {
                error: `Falta el archivo de imagen "${cap.fileKey}" requerido por ${anx.annexCode}.`,
              },
              { status: 400 }
            );
          }
          capBuffers.push(buf);
        }

        const processed = await processAnnexImages(capBuffers);
        const assetKey = `annex_${anx.id}`;
        imageAssets.set(assetKey, processed);

        annexEntries.push({
          codigo: anx.annexCode,
          imagen: assetKey,
          pie_de_foto:
            anx.description.trim() ||
            anx.label.trim() ||
            `Soporte documental ${anx.annexCode}.`,
        });
      }
    }

    const templateBuffer = await loadMasterTemplate();
    const zip = new PizZip(templateBuffer);

    const fontFamily = payload.typography?.fontFamily || "Calibri";
    const halfPoints = Math.round((payload.typography?.fontSizePt ?? 11) * 2);
    const clasificacion = payload.report.clasificacionInformacion ?? "PUBLICA";

    for (const xmlPath of ["word/document.xml", "word/styles.xml"]) {
      let xmlText = zip.file(xmlPath)?.asText();
      if (!xmlText) continue;
      if (fontFamily !== "Calibri") {
        xmlText = xmlText.replace(/Calibri/g, fontFamily);
      }
      if (xmlPath === "word/document.xml") {
        xmlText = applyClassificationToDocumentXml(
          xmlText,
          clasificacion,
          fontFamily,
          halfPoints
        );
      }
      zip.file(xmlPath, xmlText);
    }

    const imageModule = new ImageModule({
      centered: false,
      fileType: "docx",
      getImage: (tagValue: string) => {
        const asset = imageAssets.get(tagValue);
        return asset ? asset.buffer : Buffer.alloc(0);
      },
      getSize: (_img: Buffer | Uint8Array, tagValue: string) => {
        const asset = imageAssets.get(tagValue);
        return asset
          ? [asset.displayWidth, asset.displayHeight]
          : [1, 1];
      },
    });

    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      modules: [imageModule],
    });

    const city = payload.profile.city?.trim() || "Medellín";
    const issuePlace =
      payload.profile.documentIssuePlace?.trim() || "Medellín (Antioquia)";
    const contractYear = payload.profile.contractYear || payload.report.year;
    const planillaMonth =
      SPANISH_MONTHS_LOWER[(payload.report.month - 1) % 12] ?? "mes";

    const obligationsData = payload.obligations.map((ob) => {
      if (!ob.executed) {
        return {
          nro: String(ob.order),
          obligacion_literal: ob.literal,
          acciones: INACTIVITY_STANDARD_TEXT,
          evidencias_resumen: "No aplica.",
        };
      }

      const evidencesText =
        ob.annexes.length > 0
          ? ob.annexes
              .map((a) =>
                a.label.trim()
                  ? `${a.annexCode}\n${a.label.trim()}`
                  : a.annexCode
              )
              .join("\n\n")
          : "No aplica.";

      return {
        nro: String(ob.order),
        obligacion_literal: ob.literal,
        acciones: formatActionBulletsText(ob.actionsText),
        evidencias_resumen: evidencesText,
      };
    });

    const travelsData =
      payload.report.hasTravels && payload.report.travels.length > 0
        ? payload.report.travels.map((tr, idx) => ({
            item: String(idx + 1),
            orden_viaje: tr.orderNumber || "N/A",
            lugar: tr.destination || "N/A",
            fecha_inicial: tr.startDate || "N/A",
            fecha_final: tr.endDate || "N/A",
          }))
        : [
            {
              item: "1",
              orden_viaje: "N/A",
              lugar: "N/A",
              fecha_inicial: "N/A",
              fecha_final: "N/A",
            },
            {
              item: "2",
              orden_viaje: "N/A",
              lugar: "N/A",
              fecha_inicial: "N/A",
              fecha_final: "N/A",
            },
          ];

    const paymentTerms =
      payload.profile.paymentTermsText?.trim() ||
      `Se fija como valor mensual del periodo la suma de ${
        payload.report.monthlyValue || "$ 6.800.000 COP"
      }, pagadero previa presentación del informe mensual de ejecución contractual.`;

    doc.render({
      ciudad: city,
      fecha_generacion: formatSpanishDateLong(payload.report.periodEnd),
      supervisor_nombre: payload.profile.supervisorName,
      contrato_numero: payload.profile.contractNumber,
      supervisor_cargo:
        payload.profile.supervisorRole?.trim() ||
        "Supervisor de Contrato SENA",
      centro_formacion: payload.profile.trainingCenter,
      periodo_inicio_texto: formatSpanishDayMonth(payload.report.periodStart),
      periodo_fin_texto: formatSpanishDateLong(payload.report.periodEnd),
      contrato_anio: String(contractYear),
      contratista_nombre_mayus: payload.profile.fullName.toUpperCase(),
      contratista_nombre: payload.profile.fullName,
      contratista_cedula: payload.profile.documentId,
      cedula_lugar_expedicion: issuePlace,
      forma_pago: paymentTerms,
      plazo_contrato:
        payload.profile.contractTermText?.trim() ||
        `hasta el 30 de diciembre de ${contractYear}.`,
      objeto_contrato: payload.profile.contractObject,
      obligaciones: obligationsData,
      desplazamientos: travelsData,
      planilla_numero: payload.report.socialSecurityNumber || "__________",
      planilla_operador:
        payload.report.socialSecurityOperator?.trim() || "Pago Simple",
      planilla_mes: planillaMonth,
      tiene_firma: imageAssets.has("signature"),
      firma_imagen: imageAssets.has("signature") ? "signature" : "",
      tiene_anexos: annexEntries.length > 0,
      anexos: annexEntries,
    });

    const docxBuffer = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    if (payload.format === "pdf") {
      const pdfBuffer = await tryConvertDocxToPdf(docxBuffer);
      if (pdfBuffer) {
        const pdfFilename = buildOutputFilename(payload, "pdf");
        return new NextResponse(new Uint8Array(pdfBuffer), {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${pdfFilename}"`,
            "Cache-Control": "no-store",
            "X-Export-Engine": "libreoffice-pdf",
          },
        });
      }

      const docxFallbackName = buildOutputFilename(payload, "docx");
      return new NextResponse(new Uint8Array(docxBuffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${docxFallbackName}"`,
          "Cache-Control": "no-store",
          "X-Export-Engine": "docxtemplater-docx",
          "X-PDF-Fallback": "client-print",
        },
      });
    }

    const docxFilename = buildOutputFilename(payload, "docx");
    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${docxFilename}"`,
        "Cache-Control": "no-store",
        "X-Export-Engine": "docxtemplater-docx",
      },
    });
  } catch (error) {
    console.error("[/api/generar-informe] Error ensamblando informe:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error generando el informe oficial GCCON-F-087 V3.",
      },
      { status: 500 }
    );
  }
}
