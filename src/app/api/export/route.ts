import { NextResponse } from "next/server";
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  AlignmentType,
} from "docx";

export const runtime = "nodejs";

interface ExportFallbackPayload {
  title: string;
  contractorName: string;
  documentId: string;
  contractNumber: string;
  periodLabel: string;
  rows: Array<{
    order: number;
    obligation: string;
    actions: string;
    evidencesLabel: string;
  }>;
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ExportFallbackPayload;

    const headerRow = new TableRow({
      children: ["Nro", "Obligaciones", "Acciones Realizadas", "Evidencias"].map(
        (text) =>
          new TableCell({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text, bold: true, size: 20 })],
              }),
            ],
          })
      ),
    });

    const dataRows = payload.rows.map(
      (r) =>
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph(String(r.order))],
            }),
            new TableCell({
              children: [new Paragraph(r.obligation)],
            }),
            new TableCell({
              children: [new Paragraph(r.actions)],
            }),
            new TableCell({
              children: [new Paragraph(r.evidencesLabel)],
            }),
          ],
        })
    );

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: "SERVICIO NACIONAL DE APRENDIZAJE - SENA",
                  bold: true,
                  size: 24,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: payload.title || "INFORME DE EJECUCIÓN CONTRACTUAL GCCON-F-087 V3",
                  bold: true,
                  size: 20,
                }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Contratista: ${payload.contractorName} (C.C. ${payload.documentId}) · Contrato: ${payload.contractNumber} · Periodo: ${payload.periodLabel}`,
                  size: 18,
                }),
              ],
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [headerRow, ...dataRows],
            }),
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition":
          'attachment; filename="GCCON-F-087-V3-Informe.docx"',
      },
    });
  } catch (error) {
    console.error("[/api/export] Error generando documento:", error);
    return NextResponse.json(
      { error: "Error generando el documento de respaldo." },
      { status: 500 }
    );
  }
}
