"use client";

import * as React from "react";
import { WizardProvider, useWizard } from "@/hooks/use-wizard";
import { SpatialAppTemplate } from "@/components/templates";

function SpatialAppShell({ children }: { children: React.ReactNode }) {
  const { currentStep, profile } = useWizard();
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
    <SpatialAppTemplate
      brandHref="/app/paso-1"
      contractorName={displayName}
      contractLabel={displayContract}
      signatureUrl={signatureUrl}
      currentStep={currentStep}
    >
      {children}
    </SpatialAppTemplate>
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
