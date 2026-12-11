"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { GlassCard } from "@/components/atoms";
import { FormField } from "@/components/molecules";
import { Textarea } from "@/components/ui/textarea";

export interface ContractualDataCardProps {
  fullName: string;
  documentId: string;
  documentIssuePlace: string;
  city: string;
  contractNumber: string;
  trainingCenter: string;
  supervisorName: string;
  supervisorRole: string;
  paymentTermsText: string;
  contractTermText: string;
  contractObject: string;
  savedFeedback: string | null;
  onFullNameChange: (value: string) => void;
  onDocumentIdChange: (value: string) => void;
  onDocumentIssuePlaceChange: (value: string) => void;
  onCityChange: (value: string) => void;
  onContractNumberChange: (value: string) => void;
  onTrainingCenterChange: (value: string) => void;
  onSupervisorNameChange: (value: string) => void;
  onSupervisorRoleChange: (value: string) => void;
  onPaymentTermsTextChange: (value: string) => void;
  onContractTermTextChange: (value: string) => void;
  onContractObjectChange: (value: string) => void;
}

export function ContractualDataCard({
  fullName,
  documentId,
  documentIssuePlace,
  city,
  contractNumber,
  trainingCenter,
  supervisorName,
  supervisorRole,
  paymentTermsText,
  contractTermText,
  contractObject,
  savedFeedback,
  onFullNameChange,
  onDocumentIdChange,
  onDocumentIssuePlaceChange,
  onCityChange,
  onContractNumberChange,
  onTrainingCenterChange,
  onSupervisorNameChange,
  onSupervisorRoleChange,
  onPaymentTermsTextChange,
  onContractTermTextChange,
  onContractObjectChange,
}: ContractualDataCardProps) {
  const [showExtended, setShowExtended] = React.useState(false);

  return (
    <GlassCard className="flex flex-col justify-between lg:col-span-5">
      <div>
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Datos Contractuales
          </h2>
          <span className="text-xs font-semibold text-[#39A900]">
            Sincronizado
          </span>
        </div>

        <div className="space-y-3">
          <FormField
            id="st1-fullName"
            label="Nombre del Contratista"
            value={fullName}
            onChange={onFullNameChange}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormField
              id="st1-docId"
              label="Documento (C.C.)"
              value={documentId}
              onChange={onDocumentIdChange}
              mono
            />
            <FormField
              id="st1-contract"
              label="N° Contrato SECOP"
              value={contractNumber}
              onChange={onContractNumberChange}
              mono
            />
          </div>

          <FormField
            id="st1-center"
            label="Centro de Formación / Dependencia"
            value={trainingCenter}
            onChange={onTrainingCenterChange}
          />

          <FormField
            id="st1-supervisor"
            label="Supervisor Designado"
            value={supervisorName}
            onChange={onSupervisorNameChange}
          />

          {/* Campos adicionales para el Oficio oficial GCCON-F-087 V3 */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowExtended((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/80 cursor-pointer"
            >
              <span>Cláusulas y Datos del Oficio (GCCON-F-087)</span>
              {showExtended ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              )}
            </button>

            {showExtended && (
              <div className="mt-3 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <FormField
                    id="st1-city"
                    label="Ciudad"
                    value={city}
                    onChange={onCityChange}
                    placeholder="Ej. Medellín"
                  />
                  <FormField
                    id="st1-issuePlace"
                    label="Expedición C.C."
                    value={documentIssuePlace}
                    onChange={onDocumentIssuePlaceChange}
                    placeholder="Ej. Andes (Antioquia)"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <FormField
                    id="st1-supRole"
                    label="Cargo Supervisor"
                    value={supervisorRole}
                    onChange={onSupervisorRoleChange}
                    placeholder="Ej. Profesional G10 – Dinamizador"
                  />
                  <FormField
                    id="st1-term"
                    label="Plazo del Contrato"
                    value={contractTermText}
                    onChange={onContractTermTextChange}
                    placeholder="hasta el 30 de diciembre de 2026."
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="st1-paymentTerms"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Valor y Forma de Pago
                  </label>
                  <Textarea
                    id="st1-paymentTerms"
                    rows={2}
                    value={paymentTermsText}
                    onChange={(e) => onPaymentTermsTextChange(e.target.value)}
                    placeholder="Se fija como valor total la suma de..."
                    className="rounded-xl border-slate-200 bg-white text-xs leading-relaxed text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="st1-object"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Objeto Contractual
                  </label>
                  <Textarea
                    id="st1-object"
                    rows={2}
                    value={contractObject}
                    onChange={(e) => onContractObjectChange(e.target.value)}
                    placeholder="Prestar servicios personales para..."
                    className="rounded-xl border-slate-200 bg-white text-xs leading-relaxed text-slate-800"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {savedFeedback && (
        <p className="mt-3 text-[11px] font-medium text-emerald-700">
          {savedFeedback}
        </p>
      )}
    </GlassCard>
  );
}
