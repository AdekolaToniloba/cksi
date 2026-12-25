"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { hasTagManager, isAnalyticsPage, startTagManager, stopTagManager } from "@/lib/analytics/gtm";

export function GoogleTagManager({ ready, analyticsConsent, containerId }: {
  ready: boolean;
  analyticsConsent: boolean;
  containerId?: string;
}) {
  const pathname = usePathname();

  // Revoke before paint/DOM observer delivery when an excluded route is reached.
  // This also handles programmatic transitions; links use hard navigation below.
  useLayoutEffect(() => {
    if (ready && (!analyticsConsent || !isAnalyticsPage(pathname))) stopTagManager();
  }, [ready, analyticsConsent, pathname]);

  useEffect(() => {
    if (ready) startTagManager(pathname, analyticsConsent, containerId);
  }, [ready, analyticsConsent, pathname, containerId]);

  useEffect(() => {
    const navigatePrivately = (event: MouseEvent) => {
      if (!hasTagManager() || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin === window.location.origin && !isAnalyticsPage(destination.pathname)) {
        // Don't carry already-loaded GA/recording SDKs into a private document.
        event.preventDefault();
        window.location.assign(destination.href);
      }
    };
    document.addEventListener("click", navigatePrivately, true);
    return () => document.removeEventListener("click", navigatePrivately, true);
  }, []);

  // No noscript iframe: JavaScript-disabled visitors cannot grant consent here.
  return null;
}
