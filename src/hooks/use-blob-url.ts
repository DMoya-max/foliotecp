"use client";

import * as React from "react";

/**
 * Crea y revoca un Object URL únicamente cuando cambia la instancia real del Blob,
 * manteniendo la URL previa estable durante transiciones para evitar parpadeos.
 */
export function useBlobUrl(blob: Blob | null | undefined): string | null {
  const [entry, setEntry] = React.useState<{
    blob: Blob;
    url: string;
  } | null>(null);

  React.useEffect(() => {
    if (!blob) return;
    let cancelled = false;
    const url = URL.createObjectURL(blob);
    Promise.resolve().then(() => {
      if (!cancelled) {
        setEntry({ blob, url });
      }
    });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  if (!blob) return null;
  return entry?.blob === blob ? entry.url : (entry?.url ?? null);
}
