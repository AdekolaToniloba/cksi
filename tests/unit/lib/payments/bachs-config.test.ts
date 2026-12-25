import { describe, expect, it } from "vitest";

import { BachsConfigError, getBachsConfig, getSiteOrigin } from "@/lib/payments/bachs/config";

describe("getBachsConfig", () => {
  it("derives the sandbox hosts from a sandbox key", () => {
    const config = getBachsConfig({ BACHS_API_KEY: "sk_sandbox_abc" });

    expect(config).toMatchObject({
      environment: "SANDBOX",
      apiBaseUrl: "https://sandbox-api.bachs.io",
      checkoutOrigin: "https://sandbox-checkout.bachs.io",
      checkoutEnabled: true,
    });
  });

  it("keeps live checkout disabled until explicitly approved", () => {
    const pending = getBachsConfig({ BACHS_API_KEY: "sk_live_abc" });
    const approved = getBachsConfig({
      BACHS_API_KEY: "sk_live_abc",
      BACHS_LIVE_CHECKOUT_APPROVED: "true",
    });

    expect(pending).toMatchObject({ environment: "LIVE", apiBaseUrl: "https://api.bachs.io", checkoutEnabled: false });
    expect(approved.checkoutEnabled).toBe(true);
  });

  it.each([
    [{}, "BACHS_API_KEY is not set"],
    [{ BACHS_API_KEY: "pk_live_abc" }, "must start with"],
    [{ BACHS_API_KEY: "sk_sandbox_abc", BACHS_ENVIRONMENT: "live" }, "is a SANDBOX key"],
    [{ BACHS_API_KEY: "sk_sandbox_abc", BACHS_ACCOUNT_ID: "cust_123" }, "acct_"],
  ])("rejects unsafe configuration %#", (env, message) => {
    expect(() => getBachsConfig(env)).toThrow(BachsConfigError);
    expect(() => getBachsConfig(env)).toThrow(message);
  });
});

describe("getSiteOrigin", () => {
  it("uses the configured origin and never a path or query", () => {
    expect(getSiteOrigin({ SITE_URL: "https://cksi.org.ng/some/path?x=1" })).toBe(
      "https://cksi.org.ng"
    );
  });

  it("allows http only for localhost", () => {
    expect(getSiteOrigin({ SITE_URL: "http://localhost:3000" })).toBe("http://localhost:3000");
    expect(() => getSiteOrigin({ SITE_URL: "http://cksi.org.ng" })).toThrow(BachsConfigError);
  });
});
