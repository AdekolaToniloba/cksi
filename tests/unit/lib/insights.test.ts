import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The Google client packages are fully mocked: these tests never reach Google.
const mocks = vi.hoisted(() => ({
  batchRunReports: vi.fn(),
  query: vi.fn(),
  jwt: vi.fn(),
  JWT: class { constructor(options: unknown) { mocks.jwt(options); } },
}));
vi.mock("@googleapis/analyticsdata", () => ({
  auth: { JWT: mocks.JWT },
  analyticsdata: () => ({ properties: { batchRunReports: mocks.batchRunReports } }),
}));
vi.mock("@googleapis/searchconsole", () => ({
  auth: { JWT: mocks.JWT },
  searchconsole: () => ({ searchanalytics: { query: mocks.query } }),
}));

import { loadTrafficReport, ga4Requests } from "@/lib/insights/ga4";
import { loadSearchReport, searchQueries, searchWindows } from "@/lib/insights/search-console";
import { reportablePath } from "@/lib/insights/paths";
import { cachedReport, clearReportCache, REPORT_CACHE_TTL_MS, reportErrorCode, ReportTimeoutError, withTimeout } from "@/lib/insights/report";

const NOW = new Date("2026-12-25T12:00:00Z");

function setReportingEnv() {
  process.env.GA_PROPERTY_ID = "123456";
  process.env.GA_CLIENT_EMAIL = "reporting@example-project.iam.gserviceaccount.test";
  process.env.GA_PRIVATE_KEY = "-----BEGIN PRIVATE KEY-----\\nnot-a-real-key\\n-----END PRIVATE KEY-----";
  process.env.GSC_SITE_URL = "sc-domain:cksi.org";
}

const metric = (...values: number[]) => values.map((value) => ({ value: String(value) }));

function ga4Response() {
  return {
    data: {
      reports: [
        {
          dimensionHeaders: [{ name: "dateRange" }],
          rows: [
            { dimensionValues: [{ value: "previous" }], metricValues: metric(80, 100, 300) },
            { dimensionValues: [{ value: "current" }], metricValues: metric(120, 150, 420) },
          ],
        },
        { rows: [
          { dimensionValues: [{ value: "20261217" }], metricValues: metric(60, 20) },
          { dimensionValues: [{ value: "20261218" }], metricValues: metric(70, 25) },
        ] },
        { rows: [
          { dimensionValues: [{ value: "/" }], metricValues: metric(200) },
          { dimensionValues: [{ value: "/admin/donations" }], metricValues: metric(90) },
          { dimensionValues: [{ value: "/donate/success" }], metricValues: metric(40) },
          { dimensionValues: [{ value: "/blog/some-story" }], metricValues: metric(30) },
          { dimensionValues: [{ value: "/contact?email=a@b.test" }], metricValues: metric(9) },
          { dimensionValues: [{ value: "/gallery/albums/walk/" }], metricValues: metric(5) },
        ] },
        { rows: [{ dimensionValues: [{ value: "Organic Search" }], metricValues: metric(90) }] },
      ],
    },
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  clearReportCache();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  for (const name of ["GA_PROPERTY_ID", "GA_CLIENT_EMAIL", "GA_PRIVATE_KEY", "GSC_SITE_URL"]) process.env[name] = "";
  vi.restoreAllMocks();
});

describe("public path filter", () => {
  it("keeps designed and historic public paths and drops private, payment-result and query-string paths", () => {
    expect(reportablePath("/")).toBe("/");
    expect(reportablePath("/gallery/albums/walk/")).toBe("/gallery/albums/walk");
    expect(reportablePath("/blog/building-stronger-families")).toBe("/blog/building-stronger-families");
    expect(reportablePath("https://cksi.org/programs/genotype-testing")).toBe("/programs/genotype-testing");
    for (const path of [
      "/admin", "/admin/inbox", "/api/contact", "/donate/success", "/donate/demo", "/contact?email=a@b.test",
      "https://cksi.org/donate?ref=abc", "https://elsewhere.test/", "/unknown/deep/path", "/blog/Some%20Name", "",
    ]) expect(reportablePath(path), path).toBeNull();
  });
});

describe("report cache", () => {
  it("serves an aggregate for six hours, then refreshes", async () => {
    let now = 1_000_000;
    const load = vi.fn().mockResolvedValueOnce({ clicks: 1 }).mockResolvedValueOnce({ clicks: 2 });
    expect(await cachedReport("k", load, () => now)).toMatchObject({ status: "ready", data: { clicks: 1 } });
    now += REPORT_CACHE_TTL_MS - 1;
    expect(await cachedReport("k", load, () => now)).toMatchObject({ data: { clicks: 1 } });
    now += 2;
    expect(await cachedReport("k", load, () => now)).toMatchObject({ status: "ready", data: { clicks: 2 } });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("labels the last good report stale when a refresh fails, and never caches a failure", async () => {
    let now = 0;
    const load = vi.fn()
      .mockResolvedValueOnce({ clicks: 5 })
      .mockRejectedValueOnce(Object.assign(new Error("quota for user@example.test"), { code: 429 }))
      .mockResolvedValueOnce({ clicks: 6 });
    await cachedReport("k", load, () => now);
    now += REPORT_CACHE_TTL_MS + 1;
    const stale = await cachedReport("k", load, () => now);
    expect(stale).toEqual({ status: "stale", data: { clicks: 5 }, fetchedAt: new Date(0).toISOString(), code: "QUOTA_EXCEEDED" });
    expect(await cachedReport("k", load, () => now)).toMatchObject({ status: "ready", data: { clicks: 6 } });
  });

  it("reports unavailable, with a sanitised code, when nothing earlier is cached", async () => {
    const result = await cachedReport("fresh", () => Promise.reject(Object.assign(new Error("denied for reporting@x"), { code: 403 })));
    expect(result).toEqual({ status: "unavailable", code: "ACCESS_DENIED" });
    expect(JSON.stringify(result)).not.toContain("reporting@");
  });

  it("bounds slow providers with a timeout", async () => {
    vi.useFakeTimers();
    const pending = withTimeout(new Promise(() => undefined), 50);
    vi.advanceTimersByTime(51);
    await expect(pending).rejects.toBeInstanceOf(ReportTimeoutError);
    vi.useRealTimers();
    expect(reportErrorCode(new ReportTimeoutError())).toBe("TIMEOUT");
    expect(reportErrorCode(Object.assign(new Error("x"), { code: "ENOTFOUND" }))).toBe("NETWORK");
    expect(reportErrorCode(new Error("error:1E08010C:DECODER routines::unsupported"))).toBe("CREDENTIALS_INVALID");
    expect(reportErrorCode({ response: { status: 503 } })).toBe("PROVIDER_UNAVAILABLE");
  });
});

describe("GA4 traffic report", () => {
  it("asks for setup instead of showing zero when settings are missing", async () => {
    expect(await loadTrafficReport(28)).toEqual({ status: "not_configured", missing: ["GA_PROPERTY_ID", "GA_CLIENT_EMAIL", "GA_PRIVATE_KEY"] });
    expect(mocks.batchRunReports).not.toHaveBeenCalled();
  });

  it("uses GA4's own period totals, read-only scope and public paths only", async () => {
    setReportingEnv();
    mocks.batchRunReports.mockResolvedValue(ga4Response());
    const result = await loadTrafficReport(7);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.data.current).toEqual({ activeUsers: 120, sessions: 150, views: 420 });
    expect(result.data.previous).toEqual({ activeUsers: 80, sessions: 100, views: 300 });
    expect(result.data.current.activeUsers).not.toBe(20 + 25); // not a sum of daily users
    expect(result.data.topPages).toEqual([{ path: "/", views: 200 }, { path: "/blog/some-story", views: 30 }, { path: "/gallery/albums/walk", views: 5 }]);
    expect(result.data).toMatchObject({ firstDate: "2026-12-17", lastDate: "2026-12-18", channels: [{ channel: "Organic Search", sessions: 90 }] });
    expect(mocks.jwt).toHaveBeenCalledWith(expect.objectContaining({ scopes: ["https://www.googleapis.com/auth/analytics.readonly"] }));
    expect(mocks.batchRunReports).toHaveBeenCalledWith(
      expect.objectContaining({ property: "properties/123456" }),
      expect.objectContaining({ timeout: expect.any(Number) }),
    );
  });

  it("compares complete days with the previous equal period", () => {
    const [totals] = ga4Requests(28);
    expect(totals.dateRanges).toEqual([
      { startDate: "28daysAgo", endDate: "yesterday", name: "current" },
      { startDate: "56daysAgo", endDate: "29daysAgo", name: "previous" },
    ]);
  });
});

describe("Search Console report", () => {
  it("says Connect Search Console rather than 0 clicks when the property is not set", async () => {
    process.env.GA_CLIENT_EMAIL = "reporting@example-project.iam.gserviceaccount.test";
    process.env.GA_PRIVATE_KEY = "key";
    expect(await loadSearchReport(28, NOW)).toEqual({ status: "not_configured", missing: ["GSC_SITE_URL"] });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("uses final data, Pacific windows of equal length, and no search-term dimension", () => {
    const windows = searchWindows(7, NOW);
    expect(windows).toEqual({ window: { start: "2026-12-16", end: "2026-12-22" }, previousWindow: { start: "2026-12-09", end: "2026-12-15" } });
    const queries = searchQueries(windows);
    for (const query of Object.values(queries)) {
      expect(query).toMatchObject({ type: "web", dataState: "final" });
      expect(query.dimensions ?? []).not.toContain("query");
    }
    expect(queries.current.dimensions).toBeUndefined();
  });

  it("takes totals from the property-level query, not from top rows", async () => {
    setReportingEnv();
    mocks.query.mockImplementation(async ({ requestBody }: { requestBody: { dimensions?: string[]; startDate: string } }) => {
      if (!requestBody.dimensions) {
        return requestBody.startDate === "2026-12-16"
          ? { data: { rows: [{ clicks: 40, impressions: 2000, ctr: 0.02, position: 11.4 }] } }
          : { data: { rows: [{ clicks: 30, impressions: 1500, ctr: 0.02, position: 12.9 }] } };
      }
      if (requestBody.dimensions[0] === "date") {
        return { data: { rows: [{ keys: ["2026-12-21"], clicks: 6, impressions: 300 }, { keys: ["2026-12-20"], clicks: 5, impressions: 280 }] } };
      }
      return { data: { rows: [
        { keys: ["https://cksi.org/"], clicks: 20, impressions: 900 },
        { keys: ["https://cksi.org/donate?utm=x"], clicks: 4, impressions: 50 },
        { keys: ["https://cksi.org/programs/genotype-testing"], clicks: 3, impressions: 400 },
      ] } };
    });
    const result = await loadSearchReport(7, NOW);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.data.current).toEqual({ clicks: 40, impressions: 2000, ctr: 0.02, position: 11.4 });
    expect(result.data.previous.clicks).toBe(30);
    expect(result.data.dataThrough).toBe("2026-12-21");
    expect(result.data.topPages).toEqual([
      { path: "/", clicks: 20, impressions: 900 },
      { path: "/programs/genotype-testing", clicks: 3, impressions: 400 },
    ]);
    expect(mocks.jwt).toHaveBeenCalledWith(expect.objectContaining({ scopes: ["https://www.googleapis.com/auth/webmasters.readonly"] }));
  });

  it("keeps operations usable during a Google outage", async () => {
    setReportingEnv();
    mocks.query.mockRejectedValue(Object.assign(new Error("backend error"), { code: 503 }));
    expect(await loadSearchReport(28, NOW)).toEqual({ status: "unavailable", code: "PROVIDER_UNAVAILABLE" });
  });
});
