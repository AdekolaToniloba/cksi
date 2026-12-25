import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let gtm: typeof import("@/lib/analytics/gtm");
let scripts: Map<string, { id: string; async: boolean; src: string; remove: () => void }>;
let append: ReturnType<typeof vi.fn>;
let reload: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  scripts = new Map();
  reload = vi.fn();
  append = vi.fn((script) => scripts.set(script.id, script));
  vi.stubGlobal("window", {
    location: { origin: "https://cksi.org", hostname: "cksi.org", reload },
  });
  vi.stubGlobal("document", {
    title: "CKSI", cookie: "",
    referrer: "https://example.org/private?email=private@example.org",
    getElementById: (id: string) => scripts.get(id),
    createElement: () => {
      const script = { id: "", async: false, src: "", remove: () => scripts.delete(script.id) };
      return script;
    },
    head: { appendChild: append },
  });
  gtm = await import("@/lib/analytics/gtm");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("consent-gated GTM", () => {
  it("requires production, the exact origin, saved consent and a valid ID", () => {
    const base = { production: true, origin: "https://cksi.org", analyticsConsent: true,
      pathname: "/donate", containerId: "GTM-M57MXNNW" };
    expect(gtm.canLoadTagManager(base)).toBe(true);
    for (const change of [
      { production: false }, { origin: "https://preview.cksi.org" },
      { analyticsConsent: false }, { containerId: undefined },
      { containerId: "G-123" }, { pathname: "/admin/login" },
    ]) expect(gtm.canLoadTagManager({ ...base, ...change })).toBe(false);
  });

  it.each(["/admin", "/admin/users", "/api/contact", "/auth/signin", "/login",
    "/register", "/sign-in", "/sign-up", "/donate/success", "/donate/demo",
    "//evil.org", "/donate?token=secret", "/donate#secret", "/\\evil.org"])(
    "excludes sensitive or malformed path %s", (path) => {
      expect(gtm.isAnalyticsPage(path)).toBe(false);
      gtm.startTagManager(path, true, "GTM-M57MXNNW");
      expect(append).not.toHaveBeenCalled();
    },
  );

  it("does not create a queue or script before consent or without an ID", () => {
    gtm.startTagManager("/", false, "GTM-M57MXNNW");
    gtm.startTagManager("/", true);
    expect(append).not.toHaveBeenCalled();
    expect(window.dataLayer).toBeUndefined();
  });

  it("queues consent before initialization and uses the supplied container", () => {
    gtm.startTagManager("/donate", true, "GTM-M57MXNNW");
    expect(scripts.get(gtm.GTM_SCRIPT_ID)).toMatchObject({
      async: true, src: "https://www.googletagmanager.com/gtm.js?id=GTM-M57MXNNW",
    });
    expect(Array.from(window.dataLayer![0] as IArguments)).toEqual([
      "consent", "default", { analytics_storage: "granted", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied" },
    ]);
    expect(window.dataLayer![1]).toMatchObject({ event: "gtm.js" });
    expect(window.dataLayer![2]).toMatchObject({ event: "cksi_analytics_ready",
      page_location: "https://cksi.org/donate", page_referrer: "https://example.org" });
    expect(window.dataLayer![3]).toMatchObject({ event: "cksi_page_view" });
    expect(JSON.stringify(window.dataLayer)).not.toContain("private@example.org");
  });

  it("loads once and deduplicates rerenders but tracks navigation back", () => {
    for (const path of ["/", "/", "/contact", "/", "/admin"])
      gtm.startTagManager(path, true, "GTM-M57MXNNW");
    expect(append).toHaveBeenCalledTimes(1);
    const events = window.dataLayer!.filter((entry) =>
      "event" in entry && entry.event === "cksi_page_view");
    expect(events).toHaveLength(3);
  });

  it("denies consent and resets the document on withdrawal", async () => {
    gtm.stopTagManager();
    expect(reload).not.toHaveBeenCalled();
    gtm.startTagManager("/", true, "GTM-M57MXNNW");
    // The imported manager belongs to the current, reset module registry.
    const manager = (await import("@/lib/cookie-manager")).CookieManager;
    const cleanup = vi.spyOn(manager, "removeAnalyticsCookies");
    window.clarity = vi.fn();
    gtm.stopTagManager();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(window.clarity).toHaveBeenCalledWith("consentv2", {
      analytics_Storage: "denied", ad_Storage: "denied",
    });
    expect(scripts.size).toBe(0);
    expect(reload).toHaveBeenCalledOnce();
    const update = window.dataLayer!.at(-1) as IArguments;
    expect(Array.from(update)).toEqual(["consent", "update", {
      analytics_storage: "denied", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied",
    }]);
  });
});
