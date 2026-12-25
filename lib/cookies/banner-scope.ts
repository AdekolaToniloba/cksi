/** Staff screens load no optional cookies (see lib/analytics/gtm.ts), so the
 *  consent banner would only cover working space there. Consent is still
 *  asked on every public page. */
export function isConsentBannerPage(pathname: string | null): boolean {
  return !(pathname === "/admin" || pathname?.startsWith("/admin/"));
}
