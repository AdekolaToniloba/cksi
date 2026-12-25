import { SITE_URL } from "@/lib/seo";
import { CookieManager } from "@/lib/cookie-manager";

export const GTM_SCRIPT_ID = "cksi-google-tag-manager";

const EXCLUDED_PATHS = [
  "/admin", "/api", "/auth", "/login", "/register", "/sign-in", "/sign-up",
  "/donate/success", "/donate/demo",
];

let lastPage: string | undefined;

export function isAnalyticsPage(pathname: string): boolean {
  return pathname.startsWith("/") && !pathname.startsWith("//") &&
    !/[?#\\]/.test(pathname) && !EXCLUDED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function isValidGtmId(value: string | undefined): value is string {
  return typeof value === "string" && /^GTM-[A-Z0-9]+$/.test(value);
}

export function canLoadTagManager(input: {
  origin: string;
  pathname: string;
  analyticsConsent: boolean;
  production: boolean;
  containerId?: string;
}): boolean {
  return isValidGtmId(input.containerId) && input.production && input.origin === SITE_URL &&
    input.analyticsConsent && isAnalyticsPage(input.pathname);
}

export function hasTagManager(): boolean {
  return typeof document !== "undefined" && !!document.getElementById(GTM_SCRIPT_ID);
}

/** Queue only clean public paths; never donation tokens or query/form values. */
export function trackPublicPage(pathname: string): void {
  if (!hasTagManager() || !isAnalyticsPage(pathname) || lastPage === pathname) return;
  const previousPage = lastPage;
  lastPage = pathname;
  window.dataLayer?.push({
    event: "cksi_page_view",
    page_location: new URL(pathname, SITE_URL).href,
    page_title: document.title,
    page_referrer: previousPage ? new URL(previousPage, SITE_URL).href : cleanReferrer(document.referrer),
  });
}

function cleanReferrer(referrer: string): string {
  try {
    // External referrer paths can themselves contain personal identifiers.
    return new URL(referrer).origin;
  } catch {
    return "";
  }
}

export function startTagManager(pathname: string, analyticsConsent: boolean, containerId?: string): void {
  if (typeof window === "undefined" || !isValidGtmId(containerId) || !canLoadTagManager({
    origin: window.location.origin,
    pathname,
    analyticsConsent,
    production: process.env.NODE_ENV === "production",
    containerId,
  })) return;

  if (hasTagManager()) {
    trackPublicPage(pathname);
    return;
  }

  window.dataLayer = window.dataLayer || [];
  // The queue exists before the external container loads. The visitor has
  // explicitly opted in; advertising remains denied independently of that choice.
  window.gtag = function (...args) {
    // gtag queues Arguments objects, not GTM's array-based method-call format.
    // eslint-disable-next-line prefer-rest-params -- Google's queue contract requires IArguments.
    if (args.length) window.dataLayer?.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  window.dataLayer.push({
    event: "cksi_analytics_ready",
    page_location: new URL(pathname, SITE_URL).href,
    page_referrer: cleanReferrer(document.referrer),
    page_title: document.title,
  });

  const script = document.createElement("script");
  script.id = GTM_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${containerId}`;
  document.head.appendChild(script);
  trackPublicPage(pathname);
}

/** Unmounting/removing a script cannot unload its SDKs; reset the document. */
export function stopTagManager(): void {
  if (!hasTagManager()) return;
  window.gtag?.("consent", "update", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
  CookieManager.removeAnalyticsCookies();
  document.getElementById(GTM_SCRIPT_ID)?.remove();
  lastPage = undefined;
  window.location.reload();
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | IArguments>;
    clarity?: (command: string, parameters: Record<string, string>) => void;
  }
}
