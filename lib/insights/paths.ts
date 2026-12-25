// lib/insights/paths.ts
//
// Only public, approved page paths appear in Traffic & SEO. Query strings,
// fragments, admin/API/auth/payment-result paths and anything that is not a
// designed route or a historic /blog or /gallery record are dropped.
import { isAnalyticsPage } from "@/lib/analytics/gtm";
import { resolveCksiRoute } from "@/components/cksi/route-map";
import { SITE_URL } from "@/lib/seo";

const SITE_HOSTS = new Set([new URL(SITE_URL).host, `www.${new URL(SITE_URL).host}`]);

/** A reportable path for a GA4 pagePath or a Search Console page URL, or null. */
export function reportablePath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let pathname = raw;
  if (/^https?:\/\//i.test(raw)) {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return null;
    }
    if (!SITE_HOSTS.has(url.host) || url.search || url.hash) return null;
    pathname = url.pathname;
  }
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, "");
  if (!isAnalyticsPage(pathname)) return null;
  if (resolveCksiRoute(pathname).page === "404") return null;
  // Slugs are lower-case words; anything else (encoded text, e-mail-like or very long values) is not shown.
  if (!/^\/[a-z0-9\-/]*$/.test(pathname) || pathname.length > 120) return null;
  return pathname;
}
