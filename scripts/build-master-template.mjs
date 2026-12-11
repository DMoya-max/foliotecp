import fs from "node:fs";
import path from "node:path";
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

const FONT = "Calibri";
const HALF_PT = 22; // 11pt
const TITLE_HALF_PT = 24; // 12pt
const FOOTER_HALF_PT = 18; // 9pt

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
};

function makeCell(children, options = {}) {
  return new TableCell({
    borders: THIN_BORDERS,
    columnSpan: options.columnSpan,
    verticalAlign: options.verticalAlign ?? VerticalAlign.TOP,
    width: options.widthPercent
      ? { size: options.widthPercent, type: WidthType.PERCENTAGE }
      : undefined,
    shading: options.shadingFill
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

function pText(text, opts = {}) {
  return new Paragraph({
    alignment: opts.alignment,
    spacing: opts.spacing,
    indent: opts.indent,
    keepNext: opts.keepNext,
    pageBreakBefore: opts.pageBreakBefore,
    children: [
      new TextRun({
        text,
        font: FONT,
        bold: opts.bold,
        size: opts.size ?? HALF_PT,
        color: opts.color,
      }),
    ],
  });
}

async function main() {
  const root = process.cwd();
  const logoPath = path.join(root, "public", "sena-logo.png");
  const logoBytes = fs.existsSync(logoPath)
    ? fs.readFileSync(logoPath)
    : null;

  const pageHeader = new Header({
    children: [
      logoBytes
        ? new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [
              new ImageRun({
                data: logoBytes,
                transformation: { width: 58, height: 55 },
                type: "png",
              }),
            ],
          })
        : pText("SENA", {
            alignment: AlignmentType.CENTER,
            bold: true,
            size: 28,
            color: "39A900",
            spacing: { after: 80 },
          }),
    ],
  });

  const pageFooter = new Footer({
    children: [
      new Paragraph({
        tabStops: [
          { type: TabStopType.CENTER, position: TabStopPosition.MAX / 2 },
          { type: TabStopType.RIGHT, position: TabStopPosition.MAX },
        ],
        children: [
          new TextRun({ text: "\t", font: FONT, size: FOOTER_HALF_PT }),
          new TextRun({
            text: "GCCON-F-087 V3",
            font: FONT,
            size: FOOTER_HALF_PT,
            color: "475569",
          }),
          new TextRun({ text: "\t", font: FONT, size: FOOTER_HALF_PT }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT,
            size: FOOTER_HALF_PT,
            color: "475569",
          }),
        ],
      }),
    ],
  });

  const classificationTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pText("CLASIFICACIÓN DE LA INFORMACIÓN", {
                alignment: AlignmentType.CENTER,
                bold: true,
                color: "FFFFFF",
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
          makeCell([pText("Pública", { alignment: AlignmentType.CENTER })], {
            widthPercent: 22,
            verticalAlign: VerticalAlign.CENTER,
          }),
          makeCell(
            [pText("x", { alignment: AlignmentType.CENTER, bold: true })],
            {
              widthPercent: 8,
              verticalAlign: VerticalAlign.CENTER,
            }
          ),
          makeCell(
            [
              pText("Pública Clasificada", {
                alignment: AlignmentType.CENTER,
              }),
            ],
            {
              widthPercent: 27,
              verticalAlign: VerticalAlign.CENTER,
            }
          ),
          makeCell([pText("", { alignment: AlignmentType.CENTER })], {
            widthPercent: 8,
            verticalAlign: VerticalAlign.CENTER,
          }),
          makeCell(
            [pText("Pública Reservada", { alignment: AlignmentType.CENTER })],
            {
              widthPercent: 27,
              verticalAlign: VerticalAlign.CENTER,
            }
          ),
          makeCell([pText("", { alignment: AlignmentType.CENTER })], {
            widthPercent: 8,
            verticalAlign: VerticalAlign.CENTER,
          }),
        ],
      }),
    ],
  });

  const letterParagraphs = [
    pText("INFORME MENSUAL EJECUCIÓN CONTRACTUAL", {
      alignment: AlignmentType.CENTER,
      bold: true,
      size: TITLE_HALF_PT,
      spacing: { before: 220, after: 200 },
    }),
    pText("{ciudad}, {fecha_generacion}", {
      alignment: AlignmentType.RIGHT,
      spacing: { after: 200 },
    }),
    pText("Señor(a)", { spacing: { after: 40 } }),
    pText("{supervisor_nombre}", { bold: true, spacing: { after: 40 } }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: "Supervisor(a) contrato nro. ",
          font: FONT,
          size: HALF_PT,
        }),
        new TextRun({
          text: "{contrato_numero}",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
      ],
    }),
    pText("{supervisor_cargo}", { spacing: { after: 40 } }),
    pText("{centro_formacion}", { spacing: { after: 40 } }),
    pText("{ciudad}", { spacing: { after: 200 } }),
    new Paragraph({
      indent: { left: 2600 },
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: "Asunto: ",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
        new TextRun({
          text: "Informe mensual de ejecución contractual del {periodo_inicio_texto} al {periodo_fin_texto}",
          font: FONT,
          size: HALF_PT,
        }),
      ],
    }),
    new Paragraph({
      indent: { left: 2600 },
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: "Referencia: ",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
        new TextRun({
          text: "{contrato_numero} del año {contrato_anio}",
          font: FONT,
          size: HALF_PT,
        }),
      ],
    }),
    pText(
      "{contratista_nombre_mayus}, identificado con la cédula de ciudadanía nro. {contratista_cedula} de {cedula_lugar_expedicion}, en mi calidad de contratista del SENA, en cumplimiento del Contrato de Prestación de Servicios de la referencia, a continuación, presento el Informe de actividades realizadas en el mes objeto de cobro.",
      {
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 160 },
      }
    ),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "Valor y forma de Pago: ",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
        new TextRun({
          text: "{forma_pago}",
          font: FONT,
          size: HALF_PT,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "Plazo: ",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
        new TextRun({
          text: "{plazo_contrato}",
          font: FONT,
          size: HALF_PT,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: "Objeto: ",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
        new TextRun({
          text: "{objeto_contrato}",
          font: FONT,
          size: HALF_PT,
        }),
      ],
    }),
    pText("Ejecución mensual de actividades", {
      bold: true,
      keepNext: true,
      spacing: { before: 80, after: 120 },
    }),
  ];

  const obligationsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          makeCell(
            [
              pText("Nro.", {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
            ],
            { widthPercent: 7, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              pText("Obligaciones", {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
            ],
            { widthPercent: 28, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              pText("Acciones realizadas", {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
            ],
            { widthPercent: 43, verticalAlign: VerticalAlign.CENTER }
          ),
          makeCell(
            [
              pText("Evidencias", {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
            ],
            { widthPercent: 22, verticalAlign: VerticalAlign.CENTER }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(
            [
              pText("{#obligaciones}{nro}", {
                alignment: AlignmentType.CENTER,
              }),
            ],
            { widthPercent: 7 }
          ),
          makeCell(
            [
              pText("{obligacion_literal}", {
                alignment: AlignmentType.JUSTIFIED,
              }),
            ],
            { widthPercent: 28 }
          ),
          makeCell(
            [
              pText("{acciones}", {
                alignment: AlignmentType.JUSTIFIED,
              }),
            ],
            { widthPercent: 43 }
          ),
          makeCell(
            [
              pText("{evidencias_resumen}{/obligaciones}"),
            ],
            { widthPercent: 22 }
          ),
        ],
      }),
    ],
  });

  const travelsIntroParagraphs = [
    pText(
      "A continuación, relaciono los desplazamientos que realicé previo a la presentación de este informe. Una vez finalizado cada desplazamiento presenté al ordenador del gasto el informe en el Formato para legalización del desplazamiento, en el que se describieron las actividades desarrolladas y los resultados. Cada informe de legalización cuenta con el visto bueno del supervisor.",
      {
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 220, after: 120 },
      }
    ),
    pText(
      "Se lista a continuación el soporte de la legalización de los desplazamientos realizados, los cuales forman parte integral del presente informe de ejecución contractual.",
      {
        alignment: AlignmentType.JUSTIFIED,
        keepNext: true,
        spacing: { after: 140 },
      }
    ),
  ];

  const travelsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          { text: "ÍTEM", width: 10 },
          { text: "NRO. DE LA ORDEN DE VIAJE", width: 22 },
          { text: "LUGAR DE DESPLAZAMIENTO", width: 28 },
          { text: "FECHA DE DESPLAZAMIENTO INICIAL", width: 20 },
          { text: "FECHA DE DESPLAZAMIENTO FINAL", width: 20 },
        ].map((col) =>
          makeCell(
            [
              pText(col.text, {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
            ],
            { widthPercent: col.width, verticalAlign: VerticalAlign.CENTER }
          )
        ),
      }),
      new TableRow({
        cantSplit: true,
        children: [
          { text: "{#desplazamientos}{item}", width: 10 },
          { text: "{orden_viaje}", width: 22 },
          { text: "{lugar}", width: 28 },
          { text: "{fecha_inicial}", width: 20 },
          { text: "{fecha_final}{/desplazamientos}", width: 20 },
        ].map((col) =>
          makeCell(
            [
              pText(col.text, {
                alignment: AlignmentType.CENTER,
              }),
            ],
            { widthPercent: col.width, verticalAlign: VerticalAlign.CENTER }
          )
        ),
      }),
    ],
  });

  const closingParagraphs = [
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 200, after: 180 },
      children: [
        new TextRun({
          text: "Para el trámite de la cuenta me permito adjuntar: (i) Documentos electrónicos enunciados como evidencias del cumplimiento de las obligaciones contractuales, (ii) los desplazamientos realizados y (iii) el pago de la planilla de seguridad social y parafiscal nro. ",
          font: FONT,
          size: HALF_PT,
        }),
        new TextRun({
          text: "{planilla_numero}",
          font: FONT,
          bold: true,
          size: HALF_PT,
        }),
        new TextRun({
          text: " de {planilla_operador} referente al mes de {planilla_mes}.",
          font: FONT,
          size: HALF_PT,
        }),
      ],
    }),
    pText("Cordialmente,", { keepNext: true, spacing: { after: 100 } }),
    pText("{#tiene_firma}"),
    pText("{%firma_imagen}", { keepNext: true, spacing: { before: 60, after: 40 } }),
    pText("{/tiene_firma}"),
    pText("{contratista_nombre}", {
      bold: true,
      keepNext: true,
      spacing: { after: 20 },
    }),
    pText("Contratista", { keepNext: true, spacing: { after: 20 } }),
    pText("C.C. No. {contratista_cedula}", {
      spacing: { after: 320 },
    }),
    pText("{supervisor_nombre}", {
      bold: true,
      keepNext: true,
      spacing: { after: 20 },
    }),
    pText("Supervisor del contrato {contrato_numero} de {contrato_anio}", {
      spacing: { after: 120 },
    }),
  ];

  const annexParagraphs = [
    pText("{#tiene_anexos}"),
    pText("ANEXOS", {
      pageBreakBefore: true,
      alignment: AlignmentType.CENTER,
      bold: true,
      size: TITLE_HALF_PT,
      keepNext: true,
      spacing: { after: 220 },
    }),
    pText("{#anexos}"),
    pText("{codigo}", {
      bold: true,
      keepNext: true,
      spacing: { before: 180, after: 80 },
    }),
    pText("{%imagen}", {
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 80 },
    }),
    pText("{pie_de_foto}", {
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 180 },
      color: "1E293B",
    }),
    pText("{/anexos}"),
    pText("{/tiene_anexos}"),
  ];

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: FONT,
            size: HALF_PT,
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
          ...closingParagraphs,
          ...annexParagraphs,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const srcTemplatePath = path.join(
    root,
    "src",
    "templates",
    "GCCON-F-087-V3-master.docx"
  );
  const publicTemplatePath = path.join(
    root,
    "public",
    "templates",
    "GCCON-F-087-V3-master.docx"
  );

  fs.mkdirSync(path.dirname(srcTemplatePath), { recursive: true });
  fs.mkdirSync(path.dirname(publicTemplatePath), { recursive: true });
  fs.writeFileSync(srcTemplatePath, buffer);
  fs.writeFileSync(publicTemplatePath, buffer);
  console.log("Master template written:", srcTemplatePath, buffer.length, "bytes");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
