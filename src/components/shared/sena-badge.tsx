import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SenaBadgeProps {
  compact?: boolean;
}

export function SenaBadge({ compact = false }: SenaBadgeProps) {
  return (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-foliotec.png"
        alt="Logo FolioTec"
        className="h-9 w-9 shrink-0 object-contain"
      />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-base font-extrabold tracking-tight text-[#0F172A]">
            FolioTec
          </span>
          <Badge variant="sena" className="text-[11px] px-2 py-0">
            GCCON-F-087 V3
          </Badge>
        </div>
        {!compact && (
          <p className="flex items-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#39A900]" />
            SENA · Privacidad Local (Ley 1581)
          </p>
        )}
      </div>
    </div>
  );
}
