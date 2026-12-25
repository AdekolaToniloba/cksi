// components/cookies/CookieProvider.tsx
"use client";

import { ReactNode } from "react";
import { GoogleTagManager } from "@/components/analytics/google-tag-manager";
import { CookieManager } from "@/lib/cookie-manager";
import { CookieConsentContext, useCookieConsentState } from "@/hooks/use-cookie-consent";
import { CookieConsentManager } from "./cookieConsentManager";

interface CookieProviderProps {
  children: ReactNode;
  gtmId?: string;
}

export function CookieProvider({ children, gtmId }: CookieProviderProps) {
  const consent = useCookieConsentState();
  // Preferences in the editor are a draft until saved. Reading the persisted
  // choice prevents a checkbox from enabling tracking before "Save" is pressed.
  const analyticsAllowed = consent.isReady && consent.hasConsent &&
    CookieManager.getConsent().preferences?.analytical === true;

  return (
    <CookieConsentContext.Provider value={consent}>
      {children}
      <CookieConsentManager />
      <GoogleTagManager ready={consent.isReady} analyticsConsent={analyticsAllowed} containerId={gtmId} />
    </CookieConsentContext.Provider>
  );
}
