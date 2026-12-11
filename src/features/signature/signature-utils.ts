export function trimSignatureCanvas(
  source: HTMLCanvasElement,
  padding = 10
): HTMLCanvasElement | null {
  const ctx = source.getContext("2d");
  if (!ctx) return null;
  const { width, height } = source;
  const { data } = ctx.getImageData(0, 0, width, height);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + padding * 2);

  const out = document.createElement("canvas");
  out.width = cropW;
  out.height = cropH;
  out
    .getContext("2d")
    ?.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return out;
}

export async function processUploadedPngSignature(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen."));
      el.src = url;
    });
    const maxW = 700;
    const scale = Math.min(1, maxW / Math.max(img.naturalWidth, 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas no disponible.");
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const { data } = imgData;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 225 && data[i + 1] > 225 && data[i + 2] > 225) {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const trimmed = trimSignatureCanvas(canvas, 10) ?? canvas;
    return await new Promise<Blob>((resolve, reject) => {
      trimmed.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Error convirtiendo firma."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
