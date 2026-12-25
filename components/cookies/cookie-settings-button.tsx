"use client";

import { useCookieConsent } from "@/hooks/use-cookie-consent";

/** Lets visitors reopen cookie preferences after their first choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const { openPreferences } = useCookieConsent();

  return (
    <button type="button" onClick={openPreferences} className={className}>
      Cookie settings
    </button>
  );
}
