"use client";

// hooks/use-cookie-consent.ts
//
// Consent state lives in ONE place (CookieProvider) and is shared through
// context, so the banner, the preferences dialog, the "Cookie settings" link and
// analytics loading all see the same decision.
import { createContext, useContext, useEffect, useState } from "react";
import { CookiePreferences } from "../types/cookies";
import { CookieManager } from "../lib/cookie-manager";

export type CookieConsentState = {
  /** False until the saved decision has been read on the client. */
  isReady: boolean;
  /** True once the visitor has accepted, rejected or saved a choice. */
  hasConsent: boolean;
  showBanner: boolean;
  showPreferences: boolean;
  preferences: CookiePreferences;
  acceptAll: () => void;
  acceptSelected: () => void;
  rejectAll: () => void;
  openPreferences: () => void;
  closePreferences: () => void;
  updatePreference: (category: keyof CookiePreferences, value: boolean) => void;
};

export const CookieConsentContext = createContext<CookieConsentState | null>(null);

/** Owns the consent state. Call it only from CookieProvider. */
export function useCookieConsentState(): CookieConsentState {
  const [isReady, setIsReady] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>(
    CookieManager.getDefaultPreferences()
  );

  useEffect(() => {
    const { hasConsent: saved, preferences: savedPreferences } = CookieManager.getConsent();

    if (saved && savedPreferences) {
      setHasConsent(true);
      setPreferences(savedPreferences);
      CookieManager.applyCookiePreferences(savedPreferences);
    } else {
      setShowBanner(true);
    }
    setIsReady(true);
  }, []);

  const save = (choice: CookiePreferences) => {
    setPreferences(choice);
    CookieManager.setConsent(choice);
    setHasConsent(true);
    setShowBanner(false);
    setShowPreferences(false);
  };

  return {
    isReady,
    hasConsent,
    showBanner,
    showPreferences,
    preferences,
    acceptAll: () =>
      save({
        strictly_necessary: true,
        analytical: true,
        targeting: true,
        functional: true,
      }),
    acceptSelected: () => save(preferences),
    rejectAll: () => save(CookieManager.getDefaultPreferences()),
    openPreferences: () => setShowPreferences(true),
    closePreferences: () => setShowPreferences(false),
    updatePreference: (category, value) =>
      setPreferences((prev) => ({
        ...prev,
        [category]: category === "strictly_necessary" ? true : value,
      })),
  };
}

/** Reads the shared consent state. Must be used inside CookieProvider. */
export function useCookieConsent(): CookieConsentState {
  const state = useContext(CookieConsentContext);
  if (!state) {
    throw new Error("useCookieConsent must be used inside <CookieProvider>");
  }
  return state;
}
