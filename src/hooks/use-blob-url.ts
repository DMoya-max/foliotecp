"use client";

import * as React from "react";

/**
 * Crea y revoca un Object URL para un Blob sin invocar setState síncronamente
 * dentro del cuerpo de un efecto (compatible con React 19 strict hooks).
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

  return blob && entry?.blob === blob ? entry.url : null;
}
