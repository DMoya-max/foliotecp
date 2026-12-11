"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  WifiOff,
  Lock,
  ArrowRight,
  History,
  CheckCircle2,
} from "lucide-react";
import { useIndexedDB } from "@/hooks/use-indexed-db";
import { LandingTemplate } from "@/components/templates";
import { GlassCard } from "@/components/atoms";

export default function HomePage() {
  const { profile } = useIndexedDB();
  const [signatureUrl, setSignatureUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!profile?.signatureBlob) {
      setSignatureUrl(null);
      return;
    }
    const url = URL.createObjectURL(profile.signatureBlob);
    setSignatureUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profile?.signatureBlob]);

  const displayName = profile?.fullName
    ? profile.fullName.split(" ").slice(0, 2).join(" ")
    : "Contratista SENA";

  const displayContract = profile?.contractNumber
    ? `Contrato ${profile.contractNumber}`
    : "Contrato CO1.PCCNTR.0000000";

  return (
    <LandingTemplate
      contractorName={displayName}
      contractLabel={displayContract}
      signatureUrl={signatureUrl}
    >
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#2E8700] shadow-2xs backdrop-blur-sm">
            <ShieldCheck className="h-4 w-4 text-[#39A900]" />
            100% Local en tu Navegador · Cumplimiento Ley 1581 de 2012
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
            Genera tu informe{" "}
            <span className="text-[#39A900]">GCCON-F-087 V3</span> sin pelear
            con tablas en Word.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Desacopla la captura mensual de actividades y evidencias del
            ensamblaje documental. Tus obligaciones contractuales permanecen
            inmutables, tus firmas y fotos se guardan solo en IndexedDB y el
            documento final sale listo en <strong>.docx</strong> y{" "}
            <strong>.pdf</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/app/paso-1"
              className="inline-flex items-center gap-2 rounded-xl bg-[#39A900] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(57,169,0,0.3)] transition hover:bg-[#2E8700]"
            >
              Iniciar Informe Mensual
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/historial"
              className="inline-flex items-center gap-2 rounded-xl border border-white bg-white/90 px-5 py-3.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200/90 shadow-xs backdrop-blur-md transition hover:bg-white"
            >
              <History className="h-4 w-4 text-slate-500" />
              Ver Borradores Guardados
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <GlassCard as="div" className="p-7">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Garantías del Formato Oficial
            </h2>
            <ul className="mt-5 space-y-5">
              <li className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-[#2E8700]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Obligaciones Inmutables
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    El texto contractual cargado en tu perfil es de solo
                    lectura. Ninguna función ni IA puede alterarlo.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-[#2E8700]">
                  <WifiOff className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    PWA Offline-First con IndexedDB
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Trabaja sin conexión a internet. Tu cédula, firma y
                    evidencias nunca se almacenan en servidores externos.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-[#2E8700]">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Numeración Cruzada Automática
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Anexos 1.1, 1.2, 2.1… sincronizados con la tabla de 4
                    columnas y difuminado local de datos sensibles.
                  </p>
                </div>
              </li>
            </ul>
          </GlassCard>
        </div>
      </div>
    </LandingTemplate>
  );
}
