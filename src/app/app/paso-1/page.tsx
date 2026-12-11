"use client";

import * as React from "react";
import { useWizard } from "@/hooks/use-wizard";
import { StationEyebrow, StatusPill } from "@/components/atoms";
import {
  ImportReportCard,
  ContractualDataCard,
  LiveSignatureCard,
} from "@/components/organisms";
import type { Obligation, ParsedPreviousReport } from "@/types";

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

  const [fullName, setFullName] = React.useState("");
  const [documentId, setDocumentId] = React.useState("");
  const [documentIssuePlace, setDocumentIssuePlace] = React.useState("");
  const [city, setCity] = React.useState("");
  const [contractNumber, setContractNumber] = React.useState("");
  const [contractYear, setContractYear] = React.useState<number>(
    new Date().getFullYear()
  );
  const [trainingCenter, setTrainingCenter] = React.useState("");
  const [supervisorName, setSupervisorName] = React.useState("");
  const [supervisorRole, setSupervisorRole] = React.useState("");
  const [paymentTermsText, setPaymentTermsText] = React.useState("");
  const [contractTermText, setContractTermText] = React.useState("");
  const [contractObject, setContractObject] = React.useState("");
  const [obligations, setObligations] = React.useState<Obligation[]>([]);
  const [sourceFileName, setSourceFileName] = React.useState<string | null>(
    null
  );
  const [signatureBlob, setSignatureBlob] = React.useState<Blob | null>(null);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = React.useState<
    string | null
  >(null);
  const [isParsing, setIsParsing] = React.useState(false);
  const [savedFeedback, setSavedFeedback] = React.useState<string | null>(null);

  const hydratedRef = React.useRef(false);

  React.useEffect(() => {
    if (isLoading || hydratedRef.current) return;
    hydratedRef.current = true;

    if (profile) {
      setFullName(profile.fullName);
      setDocumentId(profile.documentId);
      setDocumentIssuePlace(profile.documentIssuePlace || "Andes (Antioquia)");
      setCity(profile.city || "Medellín");
      setContractNumber(profile.contractNumber);
      setContractYear(profile.contractYear || new Date().getFullYear());
      setTrainingCenter(profile.trainingCenter);
      setSupervisorName(profile.supervisorName);
      setSupervisorRole(
        profile.supervisorRole || "Profesional G10 – Dinamizador Tecnoparque"
      );
      setPaymentTermsText(profile.paymentTermsText || DEFAULT_PAYMENT_TERMS);
      setContractTermText(profile.contractTermText || DEFAULT_CONTRACT_TERM);
      setContractObject(profile.contractObject || DEFAULT_CONTRACT_OBJECT);
      setObligations([...profile.obligations]);
      setSourceFileName(profile.sourceFileName ?? null);
      setSignatureBlob(profile.signatureBlob);
    } else {
      setFullName("Julián Londoño Restrepo");
      setDocumentId("1.037.654.210");
      setDocumentIssuePlace("Andes (Antioquia)");
      setCity("Medellín");
      setContractNumber("CO1.PCCNTR.9176625");
      setContractYear(2026);
      setTrainingCenter("Centro de Servicios y Gestión Empresarial");
      setSupervisorName("Ing. Carlos Alberto Mejía Ospina");
      setSupervisorRole("Profesional G10 – Dinamizador Tecnoparque");
      setPaymentTermsText(DEFAULT_PAYMENT_TERMS);
      setContractTermText(DEFAULT_CONTRACT_TERM);
      setContractObject(DEFAULT_CONTRACT_OBJECT);
      setObligations(DEMO_OBLIGATIONS);
      setSourceFileName("Informe_Octubre_2026_GCCON-F-087.docx");
    }
  }, [isLoading, profile]);

  React.useEffect(() => {
    if (!signatureBlob) {
      setSignaturePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(signatureBlob);
    setSignaturePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [signatureBlob]);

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
      sourceFileName,
      signatureBlob,
      profile,
      upsertProfile,
    ]
  );

  React.useEffect(() => {
    if (!hydratedRef.current) return;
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
    setIsParsing(true);
    setSavedFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parser", { method: "POST", body: fd });
      const data = (await res.json()) as {
        parsed?: ParsedPreviousReport;
      };

      const parsed = data.parsed;
      const nextName = parsed?.fullName || fullName;
      const nextDoc = parsed?.documentId || documentId;
      const nextIssuePlace = parsed?.documentIssuePlace || documentIssuePlace;
      const nextCity = parsed?.city || city;
      const nextContract = parsed?.contractNumber || contractNumber;
      const nextContractYear = parsed?.contractYear || contractYear;
      const nextCenter = parsed?.trainingCenter || trainingCenter;
      const nextSup = parsed?.supervisorName || supervisorName;
      const nextSupRole = parsed?.supervisorRole || supervisorRole;
      const nextPaymentTerms = parsed?.paymentTermsText || paymentTermsText;
      const nextTerm = parsed?.contractTermText || contractTermText;
      const nextObject = parsed?.contractObject || contractObject;
      const nextObs =
        parsed?.obligations && parsed.obligations.length > 0
          ? parsed.obligations
          : obligations.length > 0
          ? obligations
          : DEMO_OBLIGATIONS;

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
        sourceFileName: file.name,
      });
      setSavedFeedback(
        `${nextObs.length} obligaciones y datos del oficio sincronizados.`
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
