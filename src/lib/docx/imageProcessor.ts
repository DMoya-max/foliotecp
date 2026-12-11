import sharp, { type OverlayOptions } from "sharp";

export interface ProcessedImageResult {
  buffer: Buffer;
  width: number;
  height: number;
  displayWidth: number;
  displayHeight: number;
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

/**
 * Normaliza la firma manuscrita:
 * - Convierte fondos blancos opacos en transparencia (si aplica)
 * - Recorta bordes vacíos (.trim())
 * - Estandariza la altura exacta a 150px en PNG transparente
 */
export async function normalizeSignatureBuffer(
  inputBuffer: Buffer,
  targetHeight = 150
): Promise<ProcessedImageResult> {
  const { data, info } = await sharp(inputBuffer)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const totalPixels = info.width * info.height;
  let transparentCount = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 20) transparentCount++;
  }

  // Si la firma viene de foto o fondo blanco opaco (<5% transparencia), remover fondo claro
  const isOpaqueBackground = transparentCount < totalPixels * 0.05;
  if (isOpaqueBackground) {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 228 && g > 228 && b > 228) {
        data[i + 3] = 0;
      } else if (r > 205 && g > 205 && b > 205) {
        data[i + 3] = Math.round(data[i + 3] * 0.35);
      }
    }
  }

  let pipeline = sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  });

  // Recortar bordes transparentes vacíos de forma segura
  try {
    const trimmed = await pipeline.trim({ threshold: 12 }).png().toBuffer();
    pipeline = sharp(trimmed);
  } catch {
    const fallbackPng = await pipeline.png().toBuffer();
    pipeline = sharp(fallbackPng);
  }

  const out = await pipeline
    .resize({
      height: targetHeight,
      fit: "inside",
      withoutEnlargement: false,
    })
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true });

  const display = fitToBox(out.info.width, out.info.height, 190, 76);

  return {
    buffer: out.data,
    width: out.info.width,
    height: out.info.height,
    displayWidth: display.width,
    displayHeight: display.height,
  };
}

/**
 * Procesa las capturas de un Anexo GCCON-F-087 V3:
 * - 1 imagen: redimensionamiento proporcional + marco sutil
 * - 2 o más imágenes: composición en grilla simétrica de 2 columnas con bordes limpios
 */
export async function processAnnexImages(
  imageBuffers: Buffer[]
): Promise<ProcessedImageResult> {
  if (imageBuffers.length === 0) {
    throw new Error("El anexo no contiene imágenes para procesar.");
  }

  if (imageBuffers.length === 1) {
    const resized = await sharp(imageBuffers[0])
      .rotate()
      .flatten({ background: "#FFFFFF" })
      .resize({
        width: 960,
        height: 680,
        fit: "inside",
        withoutEnlargement: true,
      })
      .extend({
        top: 10,
        bottom: 10,
        left: 10,
        right: 10,
        background: "#FFFFFF",
      })
      .extend({
        top: 2,
        bottom: 2,
        left: 2,
        right: 2,
        background: "#CBD5E1",
      })
      .png({ compressionLevel: 8 })
      .toBuffer({ resolveWithObject: true });

    const display = fitToBox(resized.info.width, resized.info.height, 540, 400);

    return {
      buffer: resized.data,
      width: resized.info.width,
      height: resized.info.height,
      displayWidth: display.width,
      displayHeight: display.height,
    };
  }

  // Grilla simétrica de 2 columnas para 2 o más capturas
  const cols = 2;
  const rows = Math.ceil(imageBuffers.length / cols);
  const cellW = 480;
  const cellH = 340;
  const pad = 10;
  const border = 2;
  const innerW = cellW - (pad + border) * 2;
  const innerH = cellH - (pad + border) * 2;
  const gap = 18;

  const totalW = cols * cellW + (cols + 1) * gap;
  const totalH = rows * cellH + (rows + 1) * gap;

  const tiles = await Promise.all(
    imageBuffers.map((buf) =>
      sharp(buf)
        .rotate()
        .flatten({ background: "#FFFFFF" })
        .resize(innerW, innerH, {
          fit: "contain",
          background: "#FFFFFF",
        })
        .extend({
          top: pad,
          bottom: pad,
          left: pad,
          right: pad,
          background: "#FFFFFF",
        })
        .extend({
          top: border,
          bottom: border,
          left: border,
          right: border,
          background: "#CBD5E1",
        })
        .png({ compressionLevel: 8 })
        .toBuffer()
    )
  );

  const overlays: OverlayOptions[] = tiles.map((input, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const isLastOddRow =
      row === rows - 1 && imageBuffers.length % 2 === 1 && idx === imageBuffers.length - 1;

    const left = isLastOddRow
      ? Math.round((totalW - cellW) / 2)
      : gap + col * (cellW + gap);
    const top = gap + row * (cellH + gap);

    return { input, left, top };
  });

  const composed = await sharp({
    create: {
      width: totalW,
      height: totalH,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite(overlays)
    .png({ compressionLevel: 8 })
    .toBuffer({ resolveWithObject: true });

  const display = fitToBox(
    composed.info.width,
    composed.info.height,
    560,
    Math.min(680, rows * 250)
  );

  return {
    buffer: composed.data,
    width: composed.info.width,
    height: composed.info.height,
    displayWidth: display.width,
    displayHeight: display.height,
  };
}
