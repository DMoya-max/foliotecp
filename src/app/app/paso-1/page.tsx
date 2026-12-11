"use client";

import * as React from "react";
import { useWizard } from "@/hooks/use-wizard";
import { useBlobUrl } from "@/hooks/use-blob-url";
import { StationEyebrow, StatusPill } from "@/components/atoms";
import {
  ImportReportCard,
  ContractualDataCard,
  LiveSignatureCard,
} from "@/components/organisms";
import type { Obligation, ParsedPreviousReport, UserProfile } from "@/types";

export default function Estacion01PerfilPage() {
  const { profile, upsertProfile, isLoading } = useWizard();

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Cargando perfil local desde IndexedDB...
      </div>
    );
  }

  return (
    <Estacion01PerfilForm
      key="perfil-form-mounted"
      profile={profile}
      upsertProfile={upsertProfile}
    />
  );
}

function Estacion01PerfilForm({
  profile,
  upsertProfile,
}: {
  profile: UserProfile | null;
  upsertProfile: (
    data: Omit<UserProfile, "id" | "updatedAt">
  ) => Promise<UserProfile>;
}) {
  const [fullName, setFullName] = React.useState(
    () => profile?.fullName ?? ""
  );
  const [documentId, setDocumentId] = React.useState(
    () => profile?.documentId ?? ""
  );
  const [documentIssuePlace, setDocumentIssuePlace] = React.useState(
    () => profile?.documentIssuePlace ?? ""
  );
  const [city, setCity] = React.useState(() => profile?.city ?? "");
  const [contractNumber, setContractNumber] = React.useState(
    () => profile?.contractNumber ?? ""
  );
  const [contractYear, setContractYear] = React.useState<number>(
    () => profile?.contractYear || new Date().getFullYear()
  );
  const [trainingCenter, setTrainingCenter] = React.useState(
    () => profile?.trainingCenter ?? ""
  );
  const [supervisorName, setSupervisorName] = React.useState(
    () => profile?.supervisorName ?? ""
  );
  const [supervisorRole, setSupervisorRole] = React.useState(
    () => profile?.supervisorRole ?? ""
  );
  const [paymentTermsText, setPaymentTermsText] = React.useState(
    () => profile?.paymentTermsText ?? ""
  );
  const [contractTermText, setContractTermText] = React.useState(
    () => profile?.contractTermText ?? ""
  );
  const [contractObject, setContractObject] = React.useState(
    () => profile?.contractObject ?? ""
  );
  const [obligations, setObligations] = React.useState<Obligation[]>(() =>
    profile ? [...profile.obligations] : []
  );
  const [obligationsLocked, setObligationsLocked] = React.useState(() =>
    Boolean(profile?.obligationsLocked)
  );
  const [referenceActions, setReferenceActions] = React.useState<
    Record<number, string> | undefined
  >(() => profile?.referenceActions);
  const [sourceFileName, setSourceFileName] = React.useState<string | null>(
    () => profile?.sourceFileName ?? null
  );
  const [signatureBlob, setSignatureBlob] = React.useState<Blob | null>(
    () => profile?.signatureBlob ?? null
  );
  const signaturePreviewUrl = useBlobUrl(signatureBlob);
  const [isParsing, setIsParsing] = React.useState(false);
  const [savedFeedback, setSavedFeedback] = React.useState<string | null>(null);

  const hasUserEditedRef = React.useRef(false);
  const profileMetaRef = React.useRef(profile);

  React.useEffect(() => {
    profileMetaRef.current = profile;
  }, [profile]);

  const markEdited = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => {
    return (value: T) => {
      hasUserEditedRef.current = true;
      setter(value);
    };
  };

  const persistProfile = React.useCallback(
    async (overrides?: {
      fullName?: string;
      documentId?: string;
      documentIssuePlace?: string;
      city?: string;
      contractNumber?: string;
      contractYear?: number;
      trainingCenter?: string;
      supervisorName?: string;
      supervisorRole?: string;
      paymentTermsText?: string;
      contractTermText?: string;
      contractObject?: string;
      obligations?: Obligation[];
      obligationsLocked?: boolean;
      referenceActions?: Record<number, string>;
      sourceFileName?: string | null;
      signatureBlob?: Blob | null;
    }) => {
      const currentMeta = profileMetaRef.current;
      const nextFullName = overrides?.fullName ?? fullName;
      const nextDocId = overrides?.documentId ?? documentId;
      const nextIssuePlace =
        overrides?.documentIssuePlace ?? documentIssuePlace;
      const nextCity = overrides?.city ?? city;
      const nextContract = overrides?.contractNumber ?? contractNumber;
      const nextContractYear = overrides?.contractYear ?? contractYear;
      const nextCenter = overrides?.trainingCenter ?? trainingCenter;
      const nextSupervisor = overrides?.supervisorName ?? supervisorName;
      const nextSupRole = overrides?.supervisorRole ?? supervisorRole;
      const nextPaymentTerms =
        overrides?.paymentTermsText ?? paymentTermsText;
      const nextTerm = overrides?.contractTermText ?? contractTermText;
      const nextObject = overrides?.contractObject ?? contractObject;
      const nextObligations = overrides?.obligations ?? obligations;
      const nextLocked =
        overrides?.obligationsLocked ?? obligationsLocked;
      const nextRefActions =
        overrides?.referenceActions ?? referenceActions;
      const nextSource =
        overrides?.sourceFileName !== undefined
          ? overrides.sourceFileName
          : sourceFileName;
      const signatureChanged = overrides?.signatureBlob !== undefined;
      const nextSig = signatureChanged
        ? overrides.signatureBlob ?? null
        : signatureBlob;

      const nextSignatureUpdatedAt = signatureChanged
        ? nextSig
          ? new Date().toISOString()
          : null
        : currentMeta?.signatureUpdatedAt ??
          (nextSig ? new Date().toISOString() : null);

      await upsertProfile({
        fullName: nextFullName.trim(),
        documentId: nextDocId.trim(),
        documentIssuePlace: nextIssuePlace.trim(),
        city: nextCity.trim(),
        contractNumber: nextContract.trim(),
        contractYear: nextContractYear || new Date().getFullYear(),
        contractObject: nextObject.trim(),
        paymentTermsText: nextPaymentTerms.trim(),
        contractTermText: nextTerm.trim(),
        regional: currentMeta?.regional ?? "",
        trainingCenter: nextCenter.trim(),
        supervisorName: nextSupervisor.trim(),
        supervisorRole: nextSupRole.trim(),
        obligations: nextObligations,
        obligationsLocked: nextLocked,
        referenceActions: nextRefActions,
        geminiApiKey: currentMeta?.geminiApiKey,
        sourceFileName: nextSource,
        signatureBlob: nextSig,
        signatureUpdatedAt: nextSignatureUpdatedAt,
      });
    },
    [
      fullName,
      documentId,
      documentIssuePlace,
      city,
      contractNumber,
      contractYear,
      trainingCenter,
      supervisorName,
      supervisorRole,
      paymentTermsText,
      contractTermText,
      contractObject,
      obligations,
      obligationsLocked,
      referenceActions,
      sourceFileName,
      signatureBlob,
      upsertProfile,
    ]
  );

  React.useEffect(() => {
    if (!hasUserEditedRef.current) return;
    const timer = setTimeout(() => {
      void persistProfile();
    }, 300);
    return () => clearTimeout(timer);
  }, [
    fullName,
    documentId,
    documentIssuePlace,
    city,
    contractNumber,
    contractYear,
    trainingCenter,
    supervisorName,
    supervisorRole,
    paymentTermsText,
    contractTermText,
    contractObject,
    persistProfile,
  ]);

  const handleImportFile = async (file: File) => {
    if (file.name.toLowerCase().endsWith(".pdf")) {
      setSavedFeedback(
        "La extracción automática opera sobre informes .docx (GCCON-F-087 V3)."
      );
      return;
    }

    setIsParsing(true);
    setSavedFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-docx", { method: "POST", body: fd });
      const data = (await res.json()) as {
        parsed?: ParsedPreviousReport;
        error?: string;
      };

      if (!res.ok || !data.parsed) {
        setSavedFeedback(
          data.error || "No se pudo analizar el archivo .docx."
        );
        return;
      }

      const parsed = data.parsed;
      const nextName = parsed.fullName || fullName;
      const nextDoc = parsed.documentId || documentId;
      const nextIssuePlace = parsed.documentIssuePlace || documentIssuePlace;
      const nextCity = parsed.city || city;
      const nextContract = parsed.contractNumber || contractNumber;
      const nextContractYear = parsed.contractYear || contractYear;
      const nextCenter = parsed.trainingCenter || trainingCenter;
      const nextSup = parsed.supervisorName || supervisorName;
      const nextSupRole = parsed.supervisorRole || supervisorRole;
      const nextPaymentTerms = parsed.paymentTermsText || paymentTermsText;
      const nextTerm = parsed.contractTermText || contractTermText;
      const nextObject = parsed.contractObject || contractObject;
      const extractedObs = parsed.obligations?.length ? parsed.obligations : null;
      const nextObs = extractedObs ?? obligations;
      const nextLocked = Boolean(extractedObs);
      const nextRefActions = parsed.referenceActions ?? referenceActions;

      hasUserEditedRef.current = false;
      setFullName(nextName);
      setDocumentId(nextDoc);
      setDocumentIssuePlace(nextIssuePlace);
      setCity(nextCity);
      setContractNumber(nextContract);
      setContractYear(nextContractYear);
      setTrainingCenter(nextCenter);
      setSupervisorName(nextSup);
      setSupervisorRole(nextSupRole);
      setPaymentTermsText(nextPaymentTerms);
      setContractTermText(nextTerm);
      setContractObject(nextObject);
      setObligations(nextObs);
      setObligationsLocked(nextLocked);
      setReferenceActions(nextRefActions);
      setSourceFileName(file.name);

      await persistProfile({
        fullName: nextName,
        documentId: nextDoc,
        documentIssuePlace: nextIssuePlace,
        city: nextCity,
        contractNumber: nextContract,
        contractYear: nextContractYear,
        trainingCenter: nextCenter,
        supervisorName: nextSup,
        supervisorRole: nextSupRole,
        paymentTermsText: nextPaymentTerms,
        contractTermText: nextTerm,
        contractObject: nextObject,
        obligations: nextObs,
        obligationsLocked: nextLocked,
        referenceActions: nextRefActions,
        sourceFileName: file.name,
      });
      setSavedFeedback(
        `${nextObs.length} obligaciones extraídas y datos del oficio sincronizados.`
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleSaveSignatureBlob = async (blob: Blob) => {
    hasUserEditedRef.current = false;
    setSignatureBlob(blob);
    await persistProfile({ signatureBlob: blob });
    setSavedFeedback("Firma guardada en Perfil Local.");
  };

  const handleClearSignature = () => {
    hasUserEditedRef.current = false;
    setSignatureBlob(null);
    void persistProfile({ signatureBlob: null });
    setSavedFeedback(null);
  };

  const handleSyncProfile = async () => {
    hasUserEditedRef.current = false;
    await persistProfile();
    setSavedFeedback("Perfil sincronizado en IndexedDB.");
  };

  const shortSupervisor = supervisorName.trim()
    ? supervisorName
        .trim()
        .replace(/^(Ing\.|Dr\.|Dra\.)\s*/i, "")
        .split(/\s+/)
        .slice(0, 2)
        .join(" ")
    : "";

  return (
    <div>
      {/* Cabecera de Estación 01 */}
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <StationEyebrow accent="sena">
            ESTACIÓN 01 • IDENTIDAD CONTRACTUAL
          </StationEyebrow>
          <h1 className="mt-0.5 text-[22px] font-bold tracking-tight text-slate-900">
            Perfil Personal y Lienzo de Firma Vivo
          </h1>
        </div>
        <StatusPill variant="neutral" mono className="px-3 py-1">
          Formato GCCON-F-087 V3
        </StatusPill>
      </div>

      {/* Tarjeta Superior: Importador Inteligente */}
      <ImportReportCard
        contractNumber={contractNumber}
        obligationsCount={obligations.length}
        supervisorShortName={shortSupervisor}
        sourceFileName={sourceFileName}
        isParsing={isParsing}
        onSelectFile={handleImportFile}
      />

      {/* Grid Inferior de 2 Columnas */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <ContractualDataCard
          fullName={fullName}
          documentId={documentId}
          documentIssuePlace={documentIssuePlace}
          city={city}
          contractNumber={contractNumber}
          trainingCenter={trainingCenter}
          supervisorName={supervisorName}
          supervisorRole={supervisorRole}
          paymentTermsText={paymentTermsText}
          contractTermText={contractTermText}
          contractObject={contractObject}
          savedFeedback={savedFeedback}
          onFullNameChange={markEdited(setFullName)}
          onDocumentIdChange={markEdited(setDocumentId)}
          onDocumentIssuePlaceChange={markEdited(setDocumentIssuePlace)}
          onCityChange={markEdited(setCity)}
          onContractNumberChange={markEdited(setContractNumber)}
          onTrainingCenterChange={markEdited(setTrainingCenter)}
          onSupervisorNameChange={markEdited(setSupervisorName)}
          onSupervisorRoleChange={markEdited(setSupervisorRole)}
          onPaymentTermsTextChange={markEdited(setPaymentTermsText)}
          onContractTermTextChange={markEdited(setContractTermText)}
          onContractObjectChange={markEdited(setContractObject)}
        />

        <LiveSignatureCard
          fullName={fullName}
          documentId={documentId}
          hasSavedSignature={Boolean(signatureBlob)}
          signaturePreviewUrl={signaturePreviewUrl}
          onSaveSignatureBlob={handleSaveSignatureBlob}
          onClearSignature={handleClearSignature}
          onSyncProfile={handleSyncProfile}
        />
      </div>
    </div>
  );
}
