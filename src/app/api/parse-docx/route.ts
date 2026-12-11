import { NextResponse } from "next/server";
import { parseDocxBuffer } from "@/lib/docx/parseDocx";
import {
  ALLOWED_DOCX_MIME_TYPES,
  MAX_DOCX_SIZE_BYTES,
  validateUploadedFile,
} from "@/lib/validators/informeSchema";

export const runtime = "nodejs";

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

    const fileCheck = validateUploadedFile(file, {
      allowedMimes: ALLOWED_DOCX_MIME_TYPES,
      allowedExtensions: [".docx"],
      maxBytes: MAX_DOCX_SIZE_BYTES,
      label: "documento .docx",
    });

    if (!fileCheck.valid) {
      return NextResponse.json({ error: fileCheck.error }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = parseDocxBuffer(buffer);
    const referenceActionsCount = Object.keys(
      parsed.referenceActions ?? {}
    ).length;

    return NextResponse.json({
      parsed,
      extractedCount: parsed.obligations.length,
      referenceActionsCount,
    });
  } catch (error) {
    console.error("[/api/parse-docx] Error procesando .docx:", error);
    return NextResponse.json(
      {
        error:
          "No se pudo leer el archivo .docx. Verifica que no esté corrupto o protegido con contraseña.",
      },
      { status: 422 }
    );
  }
}
