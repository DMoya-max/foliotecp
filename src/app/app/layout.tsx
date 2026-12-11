"use client";

import * as React from "react";
import { WizardProvider, useWizard } from "@/hooks/use-wizard";
import { useBlobUrl } from "@/hooks/use-blob-url";
import { SpatialAppTemplate } from "@/components/templates";
import { ApiKeyModal } from "@/components/modals/ApiKeyModal";

function SpatialAppShell({ children }: { children: React.ReactNode }) {
  const {
    currentStep,
    profile,
    geminiApiKey,
    aiModalOpen,
    setAiModalOpen,
    saveGeminiApiKey,
  } = useWizard();
  const signatureUrl = useBlobUrl(profile?.signatureBlob);

  const displayName = profile?.fullName
    ? profile.fullName.split(" ").slice(0, 2).join(" ")
    : "Contratista SENA";

  const displayContract = profile?.contractNumber
    ? `Contrato ${profile.contractNumber}`
    : "Contrato CO1.PCCNTR.0000000";

  return (
    <>
      <SpatialAppTemplate
        brandHref="/app/paso-1"
        contractorName={displayName}
        contractLabel={displayContract}
        signatureUrl={signatureUrl}
        currentStep={currentStep}
        hasGeminiKey={Boolean(geminiApiKey)}
        onOpenAiConfig={() => setAiModalOpen(true)}
      >
        {children}
      </SpatialAppTemplate>

      <ApiKeyModal
        open={aiModalOpen}
        onOpenChange={setAiModalOpen}
        currentApiKey={geminiApiKey}
        onSaveApiKey={saveGeminiApiKey}
      />
    </>
  );
}

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WizardProvider>
      <SpatialAppShell>{children}</SpatialAppShell>
    </WizardProvider>
  );
}
