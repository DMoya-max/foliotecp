import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  TabStopPosition,
  TabStopType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import {
  normalizeEvidenceImage,
  normalizeSignatureImage,
} from "@/features/evidence";
import type {
  AnnexMapping,
  Evidence,
  EvidenceCapture,
  InformationClassification,
  MonthlyReport,
  Obligation,
  ObligationResponse,
  UserProfile,
} from "@/types";

export const INACTIVITY_STANDARD_TEXT =
  "- Durante este periodo objeto de pago no se realizó esta actividad.";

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

export function formatSpanishDateLong(isoDate?: string | null): string {
  if (!isoDate) {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, "0")} de ${
      SPANISH_MONTHS_LOWER[now.getMonth()]
    } de ${now.getFullYear()}`;
  }
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  const day = match[3];
  return `${day} de ${SPANISH_MONTHS_LOWER[monthIdx]} de ${year}`;
}

export function formatSpanishDayMonth(isoDate?: string | null): string {
  if (!isoDate) return "";
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  return `${match[3]} de ${SPANISH_MONTHS_LOWER[monthIdx]}`;
}

export function getSpanishMonthName(month: number): string {
  return SPANISH_MONTHS_LOWER[(month - 1) % 12] ?? "mes";
}

export function getEvidenceCaptures(evidence: Evidence): EvidenceCapture[] {
  if (evidence.captures && evidence.captures.length > 0) {
    return evidence.captures;
  }
  return [
    {
      id: `${evidence.id}-cap-0`,
      imageBlob: evidence.imageBlob,
      mimeType: evidence.mimeType,
      width: evidence.width,
      height: evidence.height,
      hasPrivacyBlur: evidence.hasPrivacyBlur,
    },
  ];
}

/**
 * Calcula la numeración cruzada oficial del GCCON-F-087 V3:
 * - Si una obligación tiene 1 solo anexo -> Anexo {N}
 * - Si tiene múltiples anexos -> Anexo {N}.1, Anexo {N}.2...
 * - Si una obligación es "No aplica" -> omite anexos sin romper la numeración.
 */
export function buildAnnexMappings(
  obligations: readonly Obligation[],
  responses: Record<string, ObligationResponse>
): AnnexMapping[] {
  const mappings: AnnexMapping[] = [];

  for (const ob of obligations) {
    const resp = responses[ob.id];
    if (!resp || !resp.executed) {
      continue;
    }

    const total = resp.evidences.length;
    resp.evidences.forEach((evidence, idx) => {
      mappings.push({
        obligationOrder: ob.order,
        obligationId: ob.id,
        annexCode:
          total === 1 ? `Anexo ${ob.order}` : `Anexo ${ob.order}.${idx + 1}`,
        evidence,
      });
    });
  }

  return mappings;
}

export function formatActionBullets(rawText: string): string[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return ["- Sin registro de actividades en el periodo."];
  }

  return lines.map((line) => {
    if (/^[-•*]\s*/.test(line)) {
      return `- ${line.replace(/^[-•*]\s*/, "")}`;
    }
    return `- ${line}`;
  });
}

export type DocumentFontFamily =
  | "Calibri"
  | "Arial"
  | "Times New Roman"
  | "Carlito";

export const DEFAULT_DOCUMENT_FONT: DocumentFontFamily = "Calibri";
export const DEFAULT_DOCUMENT_FONT_SIZE_PT = 11;

const THIN_BLACK_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
};

function makeCell(
  children: Paragraph[],
  options?: {
    widthPercent?: number;
    shadingFill?: string;
    columnSpan?: number;
    verticalAlign?: "top" | "center" | "bottom";
  }
): TableCell {
  return new TableCell({
    borders: THIN_BLACK_BORDERS,
    columnSpan: options?.columnSpan,
    verticalAlign: options?.verticalAlign ?? VerticalAlign.TOP,
    width: options?.widthPercent
      ? { size: options.widthPercent, type: WidthType.PERCENTAGE }
      : undefined,
    shading: options?.shadingFill
      ? { type: ShadingType.CLEAR, fill: options.shadingFill }
      : undefined,
    margins: {
      top: 80,
      bottom: 80,
      left: 110,
      right: 110,
    },
    children,
  });
}

function fitToBox(
  origW: number,
  origH: number,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  const ratio = Math.min(maxW / Math.max(origW, 1), maxH / Math.max(origH, 1));
  return {
    width: Math.max(1, Math.round(origW * ratio)),
    height: Math.max(1, Math.round(origH * ratio)),
  };
}

async function loadSenaLogoBytes(): Promise<Uint8Array | null> {
  try {
    if (typeof window === "undefined") return null;
    const res = await fetch("/sena-logo.png");
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export interface DocxBuildOptions {
  /** Bytes PNG opcionales del logo SENA para entornos sin fetch (ej. pruebas Node). */
  senaLogoBytes?: Uint8Array | null;
  /** Fecha de generación personalizada (ISO YYYY-MM-DD). Por defecto usa periodEnd. */
  generationDateIso?: string;
  /** Fuente institucional para todo el documento Word (por defecto "Calibri"). */
  fontFamily?: DocumentFontFamily;
  /** Tamaño base de texto en puntos (por defecto 11 pt). */
  fontSizePt?: number;
}

/**
 * Ensambla 100% en cliente (Offline-First / Ley 1581 de 2012) el informe oficial
 * GCCON-F-087 V3 en formato .docx replicando 1:1 el formato real SENA.
 */
export async function generateGcconDocx(
  profile: UserProfile,
  report: MonthlyReport,
  options?: DocxBuildOptions
): Promise<Blob> {
  const doc = await buildGcconDocument(profile, report, options);
  return Packer.toBlob(doc);
}

/**
 * Construye el objeto Document de `docx` (útil tanto para Blob en cliente como Buffer en Node).
 */
export async function buildGcconDocument(
  profile: UserProfile,
  report: MonthlyReport,
  options?: DocxBuildOptions
): Promise<Document> {
  const annexMappings = buildAnnexMappings(
    profile.obligations,
    report.responses
  );

  const senaLogoBytes =
    options?.senaLogoBytes !== undefined
      ? options.senaLogoBytes
      : await loadSenaLogoBytes();

  const fontFamily: DocumentFontFamily =
    options?.fontFamily ?? DEFAULT_DOCUMENT_FONT;
  const clampedPt = Math.min(
    14,
    Math.max(9, options?.fontSizePt ?? DEFAULT_DOCUMENT_FONT_SIZE_PT)
  );
  const halfPoints = Math.round(clampedPt * 2);
  const titleHalfPoints = halfPoints + 2;
  const footerHalfPoints = Math.max(14, halfPoints - 4);
  const senaFallbackHalfPoints = halfPoints + 6;

  const city = profile.city?.trim() || "Medellín";
  const issuePlace = profile.documentIssuePlace?.trim() || "Medellín (Antioquia)";
  const contractYear = profile.contractYear || report.year;
  const generationDateText = formatSpanishDateLong(
    options?.generationDateIso ?? report.periodEnd
  );
  const periodStartText = formatSpanishDayMonth(report.periodStart);
  const periodEndText = formatSpanishDateLong(report.periodEnd);
  const paymentTerms =
    profile.paymentTermsText?.trim() ||
    `Se fija como valor mensual del periodo la suma de ${
      report.monthlyValue || "$ 6.800.000 COP"
    }, pagadero previa presentación del informe mensual de ejecución contractual.`;
  const contractTerm =
    profile.contractTermText?.trim() || `hasta el 30 de diciembre de ${contractYear}.`;
  const contractObject =
    profile.contractObject?.trim() ||
    "Prestar servicios personales para apoyar técnicamente la ejecución de las actividades contractuales en el centro de formación.";
  const planillaOperator = report.socialSecurityOperator?.trim() || "Pago Simple";
  const planillaMonth = getSpanishMonthName(report.month);

  // Encabezado institucional de página (Logo SENA centrado)
  const pageHeader = new Header({
    children: [
      senaLogoBytes
        ? new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [
              new ImageRun({
                data: senaLogoBytes,
                transformation: { width: 58, height: 55 },
                type: "png",
              }),
            ],
          })
        : new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: "SENA",
                font: fontFamily,
                bold: true,
                size: senaFallbackHalfPoints,
                color: "39A900",
              }),
            ],
          }),
    ],
  });

  // Pie de página oficial (GCCON-F-087 V3 centrado + número de página a la derecha)
  const pageFooter = new Footer({
    children: [
      new Paragraph({
        tabStops: [
          { type: TabStopType.CENTER, position: TabStopPosition.MAX / 2 },
          { type: TabStopType.RIGHT, position: TabStopPosition.MAX },
        ],
        children: [
          new TextRun({ text: "\t", font: fontFamily, size: footerHalfPoints }),
          new TextRun({
            text: "GCCON-F-087 V3",
            font: fontFamily,
            size: footerHalfPoints,
            color: "475569",
          }),
          new TextRun({ text: "\t", font: fontFamily, size: footerHalfPoints }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: fontFamily,
            size: footerHalfPoints,
            color: "475569",
          }),
        ],
      }),
    ],
  });

  // A. Tabla Superior de Clasificación de la Información (6 columnas)
  const clasificacion: InformationClassification =
    report.clasificacionInformacion ?? "PUBLICA";
  const markPublica = clasificacion === "PUBLICA" ? "x" : "";
  const markClasificada = clasificacion === "PUBLICA_CLASIFICADA" ? "x" : "";
  const markReservada = clasificacion === "PUBLICA_RESERVADA" ? "x" : "";

  const classificationTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "CLASIFICACIÓN DE LA INFORMACIÓN",
                    font: fontFamily,
                    bold: true,
                    size: halfPoints,
                    color: "FFFFFF",
                  }),
                ],
              }),
            ],
            {
              columnSpan: 6,
              shadingFill: "000000",
              verticalAlign: VerticalAlign.CENTER,
            }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Pública", font: fontFamily, size: halfPoints }),
                ],
              }),
            ],
            { widthPercent: 22, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: markPublica,
                    font: fontFamily,
                    bold: true,
                    size: halfPoints,
                  }),
                ],
              }),
            ],
            { widthPercent: 8, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Pública Clasificada",
                    font: fontFamily,
                    size: halfPoints,
                  }),
                ],
              }),
            ],
            { widthPercent: 27, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: markClasificada,
                    font: fontFamily,
                    bold: true,
                    size: halfPoints,
                  }),
                ],
              }),
            ],
            { widthPercent: 8, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Pública Reservada",
                    font: fontFamily,
                    size: halfPoints,
                  }),
                ],
              }),
            ],
            { widthPercent: 27, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: markReservada,
                    font: fontFamily,
                    bold: true,
                    size: halfPoints,
                  }),
                ],
              }),
            ],
            { widthPercent: 8, verticalAlign: VerticalAlign.CENTER }
          ),
        ],
      }),
    ],
  });

  // B. Título y Oficio de Remisión al Supervisor
  const letterParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 220, after: 200 },
      children: [
        new TextRun({
          text: "INFORME MENSUAL EJECUCIÓN CONTRACTUAL",
          font: fontFamily,
          bold: true,
          size: titleHalfPoints,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `${city}, ${generationDateText}`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({ text: "Señor(a)", font: fontFamily, size: halfPoints }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: profile.supervisorName,
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: "Supervisor(a) contrato nro. ",
          font: fontFamily,
          size: halfPoints,
        }),
        new TextRun({
          text: profile.contractNumber,
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: profile.supervisorRole,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: profile.trainingCenter,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [new TextRun({ text: city, font: fontFamily, size: halfPoints })],
    }),
    new Paragraph({
      indent: { left: 2600 },
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: "Asunto: ",
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
        new TextRun({
          text: `Informe mensual de ejecución contractual del ${periodStartText} al ${periodEndText}`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      indent: { left: 2600 },
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: "Referencia: ",
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
        new TextRun({
          text: `${profile.contractNumber} del año ${contractYear}`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `${profile.fullName.toUpperCase()}, identificado con la cédula de ciudadanía nro. ${profile.documentId} de ${issuePlace}, en mi calidad de contratista del SENA, en cumplimiento del Contrato de Prestación de Servicios de la referencia, a continuación, presento el Informe de actividades realizadas en el mes objeto de cobro.`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "Valor y forma de Pago: ",
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
        new TextRun({
          text: paymentTerms,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "Plazo: ",
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
        new TextRun({
          text: contractTerm,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: "Objeto: ",
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
        new TextRun({
          text: contractObject,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 80, after: 120 },
      children: [
        new TextRun({
          text: "Ejecución mensual de actividades",
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
      ],
    }),
  ];

  // C. Tabla 1: Ejecución Mensual de Actividades (4 Columnas)
  const obligationsHeaderRow = new TableRow({
    tableHeader: true,
    children: [
      makeCell(
        [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Nro.",
                font: fontFamily,
                bold: true,
                size: halfPoints,
              }),
            ],
          }),
        ],
        { widthPercent: 7, verticalAlign: VerticalAlign.CENTER }
      ),
      makeCell(
        [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Obligaciones",
                font: fontFamily,
                bold: true,
                size: halfPoints,
              }),
            ],
          }),
        ],
        { widthPercent: 28, verticalAlign: VerticalAlign.CENTER }
      ),
      makeCell(
        [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Acciones realizadas",
                font: fontFamily,
                bold: true,
                size: halfPoints,
              }),
            ],
          }),
        ],
        { widthPercent: 43, verticalAlign: VerticalAlign.CENTER }
      ),
      makeCell(
        [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Evidencias",
                font: fontFamily,
                bold: true,
                size: halfPoints,
              }),
            ],
          }),
        ],
        { widthPercent: 22, verticalAlign: VerticalAlign.CENTER }
      ),
    ],
  });

  const obligationRows = profile.obligations.map((ob) => {
    const resp = report.responses[ob.id];
    const executed = resp?.executed ?? true;
    const obAnnexes = annexMappings.filter((a) => a.obligationId === ob.id);

    const actionParagraphs = !executed
      ? [
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            children: [
              new TextRun({
                text: INACTIVITY_STANDARD_TEXT,
                font: fontFamily,
                size: halfPoints,
              }),
            ],
          }),
        ]
      : formatActionBullets(resp?.actionsText ?? "").map(
          (line) =>
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: line,
                  font: fontFamily,
                  size: halfPoints,
                }),
              ],
            })
        );

    const evidenceParagraphs: Paragraph[] = !executed
      ? [
          new Paragraph({
            children: [
              new TextRun({
                text: "No aplica.",
                font: fontFamily,
                size: halfPoints,
              }),
            ],
          }),
        ]
      : obAnnexes.length > 0
      ? obAnnexes.flatMap((a, idx) => {
          const items: Paragraph[] = [
            new Paragraph({
              spacing: { before: idx > 0 ? 100 : 0, after: 20 },
              children: [
                new TextRun({
                  text: a.annexCode,
                  font: fontFamily,
                  bold: true,
                  size: halfPoints,
                }),
              ],
            }),
          ];
          const shortDesc = a.evidence.label?.trim();
          if (shortDesc) {
            items.push(
              new Paragraph({
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: shortDesc,
                    font: fontFamily,
                    size: halfPoints,
                  }),
                ],
              })
            );
          }
          return items;
        })
      : [
          new Paragraph({
            children: [
              new TextRun({
                text: "No aplica.",
                font: fontFamily,
                size: halfPoints,
              }),
            ],
          }),
        ];

    return new TableRow({
      children: [
        makeCell(
          [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: String(ob.order),
                  font: fontFamily,
                  size: halfPoints,
                }),
              ],
            }),
          ],
          { widthPercent: 7 }
        ),
        makeCell(
          [
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              children: [
                new TextRun({
                  text: ob.literal,
                  font: fontFamily,
                  size: halfPoints,
                }),
              ],
            }),
          ],
          { widthPercent: 28 }
        ),
        makeCell(actionParagraphs, { widthPercent: 43 }),
        makeCell(evidenceParagraphs, { widthPercent: 22 }),
      ],
    });
  });

  const obligationsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [obligationsHeaderRow, ...obligationRows],
  });

  // D. Bloque y Tabla 2: Desplazamientos (5 Columnas)
  const travelsIntroParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 220, after: 120 },
      children: [
        new TextRun({
          text: "A continuación, relaciono los desplazamientos que realicé previo a la presentación de este informe. Una vez finalizado cada desplazamiento presenté al ordenador del gasto el informe en el Formato para legalización del desplazamiento, en el que se describieron las actividades desarrolladas y los resultados. Cada informe de legalización cuenta con el visto bueno del supervisor.",
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: "Se lista a continuación el soporte de la legalización de los desplazamientos realizados, los cuales forman parte integral del presente informe de ejecución contractual.",
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
  ];

  const travelRowsData =
    report.hasTravels && report.travels.length > 0
      ? report.travels.map((tr, i) => ({
          item: String(i + 1),
          orderNumber: tr.orderNumber || "N/A",
          destination: tr.destination || "N/A",
          startDate: tr.startDate || "N/A",
          endDate: tr.endDate || "N/A",
        }))
      : [
          {
            item: "1",
            orderNumber: "N/A",
            destination: "N/A",
            startDate: "N/A",
            endDate: "N/A",
          },
          {
            item: "2",
            orderNumber: "N/A",
            destination: "N/A",
            startDate: "N/A",
            endDate: "N/A",
          },
        ];

  const travelsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          { text: "ÍTEM", width: 10 },
          { text: "NRO. DE LA ORDEN DE VIAJE", width: 22 },
          { text: "LUGAR DE DESPLAZAMIENTO", width: 28 },
          { text: "FECHA DE DESPLAZAMIENTO INICIAL", width: 20 },
          { text: "FECHA DE DESPLAZAMIENTO FINAL", width: 20 },
        ].map((col) =>
          makeCell(
            [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: col.text,
                    font: fontFamily,
                    bold: true,
                    size: halfPoints,
                  }),
                ],
              }),
            ],
            { widthPercent: col.width, verticalAlign: VerticalAlign.CENTER }
          )
        ),
      }),
      ...travelRowsData.map(
        (row) =>
          new TableRow({
            children: [
              row.item,
              row.orderNumber,
              row.destination,
              row.startDate,
              row.endDate,
            ].map((val) =>
              makeCell(
                [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: val,
                        font: fontFamily,
                        size: halfPoints,
                      }),
                    ],
                  }),
                ],
                { verticalAlign: VerticalAlign.CENTER }
              )
            ),
          })
      ),
    ],
  });

  // E. Párrafo de Seguridad Social y Bloque Dual de Firmas
  const closingAndSignatures: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 200, after: 180 },
      children: [
        new TextRun({
          text: `Para el trámite de la cuenta me permito adjuntar: (i) Documentos electrónicos enunciados como evidencias del cumplimiento de las obligaciones contractuales, (ii) los desplazamientos realizados y (iii) el pago de la planilla de seguridad social y parafiscal nro. ${
            report.socialSecurityNumber || "__________"
          } de ${planillaOperator} referente al mes de ${planillaMonth}.`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({ text: "Cordialmente,", font: fontFamily, size: halfPoints }),
      ],
    }),
  ];

  if (profile.signatureBlob) {
    const sigImg = await normalizeSignatureImage(profile.signatureBlob, 300);
    const fitted = fitToBox(sigImg.width, sigImg.height, 190, 76);
    closingAndSignatures.push(
      new Paragraph({
        spacing: { before: 80, after: 40 },
        children: [
          new ImageRun({
            data: sigImg.uint8Array,
            transformation: fitted,
            type: "png",
          }),
        ],
      })
    );
  } else {
    closingAndSignatures.push(
      new Paragraph({
        spacing: { before: 360, after: 40 },
        children: [new TextRun({ text: "", font: fontFamily, size: halfPoints })],
      })
    );
  }

  closingAndSignatures.push(
    new Paragraph({
      spacing: { after: 20 },
      children: [
        new TextRun({
          text: profile.fullName,
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 20 },
      children: [
        new TextRun({ text: "Contratista", font: fontFamily, size: halfPoints }),
      ],
    }),
    new Paragraph({
      spacing: { after: 320 },
      children: [
        new TextRun({
          text: `C.C. No. ${profile.documentId}`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 20 },
      children: [
        new TextRun({
          text: profile.supervisorName,
          font: fontFamily,
          bold: true,
          size: halfPoints,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: `Supervisor del contrato ${profile.contractNumber} de ${contractYear}`,
          font: fontFamily,
          size: halfPoints,
        }),
      ],
    })
  );

  // F. Sección Final: ANEXOS (Salto de página)
  const annexChildren: Paragraph[] = [];
  if (annexMappings.length > 0) {
    annexChildren.push(
      new Paragraph({
        pageBreakBefore: true,
        alignment: AlignmentType.CENTER,
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: "ANEXOS",
            font: fontFamily,
            bold: true,
            size: titleHalfPoints,
          }),
        ],
      })
    );

    for (const item of annexMappings) {
      annexChildren.push(
        new Paragraph({
          spacing: { before: 200, after: 100 },
          children: [
            new TextRun({
              text: item.annexCode,
              font: fontFamily,
              bold: true,
              size: halfPoints,
            }),
          ],
        })
      );

      const captures = getEvidenceCaptures(item.evidence);
      for (const cap of captures) {
        const norm = await normalizeEvidenceImage(cap.imageBlob, 1160);
        const dims = fitToBox(norm.width, norm.height, 560, 420);

        annexChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [
              new ImageRun({
                data: norm.uint8Array,
                transformation: dims,
                type: "jpg",
              }),
            ],
          })
        );
      }

      const caption =
        item.evidence.description?.trim() || item.evidence.label?.trim();
      if (caption) {
        annexChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 180 },
            children: [
              new TextRun({
                text: caption,
                font: fontFamily,
                size: halfPoints,
                color: "1E293B",
              }),
            ],
          })
        );
      }
    }
  }

  return new Document({
    styles: {
      default: {
        document: {
          run: {
            font: fontFamily,
            size: halfPoints,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1134,
              bottom: 1134,
              left: 1134,
              right: 1134,
            },
          },
        },
        headers: {
          default: pageHeader,
        },
        footers: {
          default: pageFooter,
        },
        children: [
          classificationTable,
          ...letterParagraphs,
          obligationsTable,
          ...travelsIntroParagraphs,
          travelsTable,
          ...closingAndSignatures,
          ...annexChildren,
        ],
      },
    ],
  });
}
