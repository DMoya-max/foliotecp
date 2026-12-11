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

const DEMO_OBLIGATIONS: Obligation[] = [
  {
    id: "ob-01",
    order: 1,
    literal:
      "Diseñar, desarrollar, probar y documentar los módulos de software asignados para el sistema de gestión académica del SENA, cumpliendo con los estándares de arquitectura, seguridad y control de versiones establecidos por la entidad.",
  },
  {
    id: "ob-02",
    order: 2,
    literal:
      "Elaborar y mantener actualizada la documentación técnica, manuales de despliegue y especificaciones OpenAPI de los servicios REST implementados.",
  },
  {
    id: "ob-03",
    order: 3,
    literal:
      "Realizar pruebas unitarias, de integración y validación de calidad de código previo al paso a producción de cada entrega funcional.",
  },
  {
    id: "ob-04",
    order: 4,
    literal:
      "Brindar soporte técnico de segundo nivel y atención oportuna a incidentes reportados sobre las plataformas académicas del Centro de Servicios y Gestión Empresarial.",
  },
  {
    id: "ob-05",
    order: 5,
    literal:
      "Participar en las reuniones semanales de seguimiento técnico, comités de arquitectura y sesiones de planeación con la supervisión del contrato.",
  },
  {
    id: "ob-06",
    order: 6,
    literal:
      "Realizar jornadas de capacitación presencial en centros regionales asignados cuando sean programadas por la coordinación académica.",
  },
  {
    id: "ob-07",
    order: 7,
    literal:
      "Aplicar los lineamientos de seguridad de la información, protección de datos personales (Ley 1581 de 2012) y buenas prácticas OWASP en los desarrollos entregados.",
  },
];

const DEFAULT_PAYMENT_TERMS =
  "Se fija como valor total la suma de CINCUENTA Y UN MILLONES SETECIENTOS MIL PESOS ($51.700.000). Esta suma será pagada por el SENA al contratista en mensualidades vencidas previa presentación del informe mensual de ejecución contractual.";

const DEFAULT_CONTRACT_TERM = "hasta el 30 de diciembre de 2026.";

const DEFAULT_CONTRACT_OBJECT =
  "Prestar servicios personales para apoyar técnicamente la ejecución de las actividades de los laboratorios en el centro de formación.";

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
    () => profile?.fullName ?? "Julián Londoño Restrepo"
  );
  const [documentId, setDocumentId] = React.useState(
    () => profile?.documentId ?? "1.037.654.210"
  );
  const [documentIssuePlace, setDocumentIssuePlace] = React.useState(
    () => profile?.documentIssuePlace || "Andes (Antioquia)"
  );
  const [city, setCity] = React.useState(() => profile?.city || "Medellín");
  const [contractNumber, setContractNumber] = React.useState(
    () => profile?.contractNumber ?? "CO1.PCCNTR.9176625"
  );
  const [contractYear, setContractYear] = React.useState<number>(
    () => profile?.contractYear || 2026
  );
  const [trainingCenter, setTrainingCenter] = React.useState(
    () => profile?.trainingCenter ?? "Centro de Servicios y Gestión Empresarial"
  );
  const [supervisorName, setSupervisorName] = React.useState(
    () => profile?.supervisorName ?? "Ing. Carlos Alberto Mejía Ospina"
  );
  const [supervisorRole, setSupervisorRole] = React.useState(
    () =>
      profile?.supervisorRole || "Profesional G10 – Dinamizador Tecnoparque"
  );
  const [paymentTermsText, setPaymentTermsText] = React.useState(
    () => profile?.paymentTermsText || DEFAULT_PAYMENT_TERMS
  );
  const [contractTermText, setContractTermText] = React.useState(
    () => profile?.contractTermText || DEFAULT_CONTRACT_TERM
  );
  const [contractObject, setContractObject] = React.useState(
    () => profile?.contractObject || DEFAULT_CONTRACT_OBJECT
  );
  const [obligations, setObligations] = React.useState<Obligation[]>(() =>
    profile ? [...profile.obligations] : DEMO_OBLIGATIONS
  );
  const [obligationsLocked, setObligationsLocked] = React.useState(() =>
    Boolean(profile?.obligationsLocked)
  );
  const [referenceActions, setReferenceActions] = React.useState<
    Record<number, string> | undefined
  >(() => profile?.referenceActions);
  const [sourceFileName, setSourceFileName] = React.useState<string | null>(() =>
    profile
      ? profile.sourceFileName ?? null
      : "Informe_Octubre_2026_GCCON-F-087.docx"
  );
  const [signatureBlob, setSignatureBlob] = React.useState<Blob | null>(
    () => profile?.signatureBlob ?? null
  );
  const signaturePreviewUrl = useBlobUrl(signatureBlob);
  const [isParsing, setIsParsing] = React.useState(false);
  const [savedFeedback, setSavedFeedback] = React.useState<string | null>(null);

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
      const nextSig =
        overrides?.signatureBlob !== undefined
          ? overrides.signatureBlob
          : signatureBlob;

      await upsertProfile({
        fullName: nextFullName.trim() || "Contratista SENA",
        documentId: nextDocId.trim() || "0000000000",
        documentIssuePlace: nextIssuePlace.trim() || "Medellín (Antioquia)",
        city: nextCity.trim() || "Medellín",
        contractNumber: nextContract.trim() || "CO1.PCCNTR.0000000",
        contractYear: nextContractYear || new Date().getFullYear(),
        contractObject: nextObject.trim() || DEFAULT_CONTRACT_OBJECT,
        paymentTermsText: nextPaymentTerms.trim() || DEFAULT_PAYMENT_TERMS,
        contractTermText: nextTerm.trim() || DEFAULT_CONTRACT_TERM,
        regional: profile?.regional || "Regional Antioquia",
        trainingCenter: nextCenter.trim() || "Centro de Formación SENA",
        supervisorName: nextSupervisor.trim() || "Supervisor Designado",
        supervisorRole:
          nextSupRole.trim() || "Supervisor de Contrato SENA",
        obligations:
          nextObligations.length > 0 ? nextObligations : DEMO_OBLIGATIONS,
        obligationsLocked: nextLocked,
        referenceActions: nextRefActions,
        geminiApiKey: profile?.geminiApiKey,
        sourceFileName: nextSource,
        signatureBlob: nextSig,
        signatureUpdatedAt: nextSig ? new Date().toISOString() : null,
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
      profile,
      upsertProfile,
    ]
  );

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void persistProfile();
    }, 250);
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
      const nextObs =
        extractedObs ??
        (obligations.length > 0 ? obligations : DEMO_OBLIGATIONS);
      const nextLocked = Boolean(extractedObs);
      const nextRefActions = parsed.referenceActions ?? referenceActions;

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
        `${nextObs.length} obligaciones bloqueadas como inmutables y datos del oficio sincronizados.`
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleSaveSignatureBlob = async (blob: Blob) => {
    setSignatureBlob(blob);
    await persistProfile({ signatureBlob: blob });
    setSavedFeedback("Firma guardada en Perfil Local.");
  };

  const handleClearSignature = () => {
    setSignatureBlob(null);
    void persistProfile({ signatureBlob: null });
    setSavedFeedback(null);
  };

  const handleSyncProfile = async () => {
    await persistProfile();
    setSavedFeedback("Perfil sincronizado en IndexedDB.");
  };

  const shortSupervisor = supervisorName
    ? supervisorName
        .replace(/^(Ing\.|Dr\.|Dra\.)\s*/i, "")
        .split(" ")
        .slice(0, 2)
        .join(" ")
    : "Carlos Alberto";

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
          onFullNameChange={setFullName}
          onDocumentIdChange={setDocumentId}
          onDocumentIssuePlaceChange={setDocumentIssuePlace}
          onCityChange={setCity}
          onContractNumberChange={setContractNumber}
          onTrainingCenterChange={setTrainingCenter}
          onSupervisorNameChange={setSupervisorName}
          onSupervisorRoleChange={setSupervisorRole}
          onPaymentTermsTextChange={setPaymentTermsText}
          onContractTermTextChange={setContractTermText}
          onContractObjectChange={setContractObject}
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
