"use client";

import * as React from "react";
import { SpatialAppTemplate } from "./SpatialAppTemplate";

export interface LandingTemplateProps {
  contractorName: string;
  contractLabel: string;
  signatureUrl: string | null;
  children: React.ReactNode;
}

export function LandingTemplate({
  contractorName,
  contractLabel,
  signatureUrl,
  children,
}: LandingTemplateProps) {
  return (
    <SpatialAppTemplate
      brandHref="/"
      contractorName={contractorName}
      contractLabel={contractLabel}
      signatureUrl={signatureUrl}
      currentStep={null}
      centerContent
    >
      {children}
    </SpatialAppTemplate>
  );
}
