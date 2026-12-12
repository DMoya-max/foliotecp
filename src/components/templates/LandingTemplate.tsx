"use client";

import * as React from "react";
import { SpatialAppTemplate } from "./SpatialAppTemplate";

export interface LandingTemplateProps {
  contractorName: string;
  contractLabel: string;
  signatureUrl: string | null;
  hasGeminiKey?: boolean;
  onOpenAiConfig?: () => void;
  children: React.ReactNode;
}

export function LandingTemplate({
  contractorName,
  contractLabel,
  signatureUrl,
  hasGeminiKey = false,
  onOpenAiConfig,
  children,
}: LandingTemplateProps) {
  return (
    <SpatialAppTemplate
      brandHref="/"
      contractorName={contractorName}
      contractLabel={contractLabel}
      signatureUrl={signatureUrl}
      currentStep={null}
      showBottomDock={false}
      hasGeminiKey={hasGeminiKey}
      onOpenAiConfig={onOpenAiConfig}
      centerContent
    >
      {children}
    </SpatialAppTemplate>
  );
}
