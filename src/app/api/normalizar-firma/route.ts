import { NextResponse } from "next/server";
import { normalizeSignatureBuffer } from "@/lib/docx/imageProcessor";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_SIGNATURE_SIZE_BYTES,
  validateUploadedFile,
} from "@/lib/validators/informeSchema";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Adjunta una imagen de firma (PNG, JPEG o WebP)." },
        { status: 400 }
      );
    }

    const fileCheck = validateUploadedFile(file, {
      allowedMimes: ALLOWED_IMAGE_MIME_TYPES,
      allowedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
      maxBytes: MAX_SIGNATURE_SIZE_BYTES,
      label: "archivo de firma",
    });

    if (!fileCheck.valid) {
      return NextResponse.json({ error: fileCheck.error }, { status: 400 });
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const normalized = await normalizeSignatureBuffer(inputBuffer, 150);

    return new NextResponse(new Uint8Array(normalized.buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
        "X-Signature-Width": String(normalized.width),
        "X-Signature-Height": String(normalized.height),
      },
    });
  } catch (error) {
    console.error("[/api/normalizar-firma] Error normalizando firma:", error);
    return NextResponse.json(
      { error: "No se pudo normalizar la imagen de firma." },
      { status: 500 }
    );
  }
}
