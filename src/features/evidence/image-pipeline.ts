import type { AnnexMapping } from "@/types";

export interface NormalizedImagePayload {
  blob: Blob;
  uint8Array: Uint8Array;
  width: number;
  height: number;
  mimeType: "image/jpeg" | "image/png";
}

async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new Error("No se pudo decodificar la imagen."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Comprime y normaliza una evidencia fotográfica para inserción uniforme
 * en el informe GCCON-F-087 V3 (máximo 1000px, JPEG 85%).
 */
export async function normalizeEvidenceImage(
  blob: Blob,
  maxWidth = 1000,
  quality = 0.85
): Promise<NormalizedImagePayload> {
  const img = await loadImageFromBlob(blob);
  const scale = Math.min(1, maxWidth / Math.max(img.naturalWidth, 1));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto 2D no disponible para normalizar imagen.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const compressedBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Error comprimiendo evidencia."));
      },
      "image/jpeg",
      quality
    );
  });

  const buffer = await compressedBlob.arrayBuffer();
  return {
    blob: compressedBlob,
    uint8Array: new Uint8Array(buffer),
    width,
    height,
    mimeType: "image/jpeg",
  };
}

/**
 * Normaliza la firma manuscrita manteniendo transparencia PNG y relación de aspecto.
 */
export async function normalizeSignatureImage(
  blob: Blob,
  maxWidth = 340
): Promise<NormalizedImagePayload> {
  const img = await loadImageFromBlob(blob);
  const scale = Math.min(1, maxWidth / Math.max(img.naturalWidth, 1));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto 2D no disponible para firma.");
  }

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Error procesando PNG de firma."));
    }, "image/png");
  });

  const buffer = await pngBlob.arrayBuffer();
  return {
    blob: pngBlob,
    uint8Array: new Uint8Array(buffer),
    width,
    height,
    mimeType: "image/png",
  };
}

/**
 * Compone un conjunto de anexos en una grilla fotográfica limpia (2 columnas por defecto)
 * útil para láminas compactas de evidencias.
 */
export async function composeAnnexGrid(
  annexes: AnnexMapping[],
  columns = 2
): Promise<NormalizedImagePayload | null> {
  if (annexes.length === 0) return null;

  const cellW = 480;
  const cellH = 360;
  const headerH = 38;
  const gap = 20;
  const cols = Math.min(columns, annexes.length);
  const rows = Math.ceil(annexes.length / cols);

  const totalW = cols * cellW + (cols + 1) * gap;
  const totalH = rows * (cellH + headerH) + (rows + 1) * gap;

  const canvas = document.createElement("canvas");
  canvas.width = totalW;
  canvas.height = totalH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, totalW, totalH);

  for (let i = 0; i < annexes.length; i++) {
    const item = annexes[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = gap + col * (cellW + gap);
    const y = gap + row * (cellH + headerH + gap);

    // Marco
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cellW, cellH + headerH);

    // Cabecera verde SENA
    ctx.fillStyle = "#E8F5E1";
    ctx.fillRect(x + 1, y + 1, cellW - 2, headerH - 2);
    ctx.fillStyle = "#1E5A00";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(
      `${item.annexCode} — ${item.evidence.label}`.slice(0, 48),
      x + 12,
      y + 24
    );

    // Imagen centrada dentro de la celda
    const img = await loadImageFromBlob(item.evidence.imageBlob);
    const pad = 10;
    const availW = cellW - pad * 2;
    const availH = cellH - pad * 2;
    const ratio = Math.min(
      availW / Math.max(img.naturalWidth, 1),
      availH / Math.max(img.naturalHeight, 1)
    );
    const drawW = img.naturalWidth * ratio;
    const drawH = img.naturalHeight * ratio;
    const drawX = x + pad + (availW - drawW) / 2;
    const drawY = y + headerH + pad + (availH - drawH) / 2;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  const gridBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Error componiendo grilla de anexos."));
      },
      "image/jpeg",
      0.88
    );
  });

  const buffer = await gridBlob.arrayBuffer();
  return {
    blob: gridBlob,
    uint8Array: new Uint8Array(buffer),
    width: totalW,
    height: totalH,
    mimeType: "image/jpeg",
  };
}
