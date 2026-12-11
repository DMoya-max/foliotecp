"use client";

import Link from "next/link";
import { PenTool } from "lucide-react";

export interface SignaturePreviewBadgeProps {
  signatureUrl: string | null;
  href?: string;
}

export function SignaturePreviewBadge({
  signatureUrl,
  href = "/app/paso-1",
}: SignaturePreviewBadgeProps) {
  return (
    <Link
      href={href}
      title="Editar perfil contractual y firma"
      className="flex h-8 min-w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/90 px-2 transition hover:border-emerald-200 hover:bg-emerald-50/50 sm:h-9 sm:min-w-[68px] sm:px-2.5"
    >
      {signatureUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={signatureUrl}
          alt="Miniatura firma digital"
          className="max-h-6 max-w-[64px] object-contain"
        />
      ) : (
        <PenTool className="h-4 w-4 text-slate-400" />
      )}
    </Link>
  );
}
