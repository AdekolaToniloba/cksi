import { describe, expect, it } from "vitest";
import { isConsentBannerPage } from "@/lib/cookies/banner-scope";
import { isAnalyticsPage } from "@/lib/analytics/gtm";

describe("cookie banner scope", () => {
  it("asks for consent on public pages", () => {
    for (const path of ["/", "/donate", "/contact", "/administration-news"]) {
      expect(isConsentBannerPage(path)).toBe(true);
    }
  });

  it("stays out of staff screens, which load no optional cookies", () => {
    for (const path of ["/admin", "/admin/inbox", "/admin/donations/receipts"]) {
      expect(isConsentBannerPage(path)).toBe(false);
      expect(isAnalyticsPage(path)).toBe(false);
    }
  });
});
