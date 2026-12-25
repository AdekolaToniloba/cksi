// lib/insights/search-console.ts
//
// Read-only Search Console report for Traffic & SEO: Google web search clicks,
// impressions, CTR, average position and leading landing pages. Uses final
// data and Pacific dates, as Search Console does. Totals come from a query
// without dimensions, never from adding up top rows or averaging daily
// positions. Search terms are not requested.
import "server-only";
import { auth as googleAuth, searchconsole, type searchconsole_v1 } from "@googleapis/searchconsole";
import { addDays, type TrendPeriod } from "@/lib/admin/time";
import { reportablePath } from "@/lib/insights/paths";
import { cachedReport, missingSettings, REPORT_TIMEOUT_MS, reportingKey, type ReportResult } from "@/lib/insights/report";

export const SEARCH_CONSOLE_SETTINGS = ["GSC_SITE_URL", "GA_CLIENT_EMAIL", "GA_PRIVATE_KEY"] as const;

/** Final Search Console data usually lags by about two days; the window ends three days ago. */
export const SEARCH_DATA_LAG_DAYS = 3;

export type SearchTotals = { clicks: number; impressions: number; ctr: number; position: number | null };

export type SearchReport = {
  siteUrl: string;
  days: TrendPeriod;
  window: { start: string; end: string };
  previousWindow: { start: string; end: string };
  /** Latest date with final data in the current window, if any. */
  dataThrough: string | null;
  current: SearchTotals;
  previous: SearchTotals;
  daily: { date: string; clicks: number; impressions: number }[];
  topPages: { path: string; clicks: number; impressions: number }[];
};

type Row = searchconsole_v1.Schema$ApiDataRow;

export function pacificDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function searchWindows(days: TrendPeriod, now: Date = new Date()) {
  const end = addDays(pacificDate(now), -SEARCH_DATA_LAG_DAYS);
  const start = addDays(end, -(days - 1));
  const previousEnd = addDays(start, -1);
  return { window: { start, end }, previousWindow: { start: addDays(previousEnd, -(days - 1)), end: previousEnd } };
}

function totals(rows: Row[] | undefined): SearchTotals {
  const row = rows?.[0];
  if (!row) return { clicks: 0, impressions: 0, ctr: 0, position: null };
  return { clicks: row.clicks ?? 0, impressions: row.impressions ?? 0, ctr: row.ctr ?? 0, position: row.impressions ? row.position ?? null : null };
}

export function parseSearchRows(
  siteUrl: string,
  days: TrendPeriod,
  windows: ReturnType<typeof searchWindows>,
  rows: { current?: Row[]; previous?: Row[]; daily?: Row[]; pages?: Row[] },
): SearchReport {
  const daily = (rows.daily ?? [])
    .map((row) => ({ date: row.keys?.[0] ?? "", clicks: row.clicks ?? 0, impressions: row.impressions ?? 0 }))
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  const pages = new Map<string, { clicks: number; impressions: number }>();
  for (const row of rows.pages ?? []) {
    const path = reportablePath(row.keys?.[0]);
    if (!path) continue;
    const entry = pages.get(path) ?? { clicks: 0, impressions: 0 };
    entry.clicks += row.clicks ?? 0;
    entry.impressions += row.impressions ?? 0;
    pages.set(path, entry);
  }
  return {
    siteUrl,
    days,
    ...windows,
    dataThrough: daily.at(-1)?.date ?? null,
    current: totals(rows.current),
    previous: totals(rows.previous),
    daily,
    topPages: [...pages].map(([path, value]) => ({ path, ...value }))
      .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
      .slice(0, 10),
  };
}

export function searchQueries(windows: ReturnType<typeof searchWindows>): Record<"current" | "previous" | "daily" | "pages", searchconsole_v1.Schema$SearchAnalyticsQueryRequest> {
  const base = { type: "web", dataState: "final" } as const;
  return {
    current: { ...base, startDate: windows.window.start, endDate: windows.window.end },
    previous: { ...base, startDate: windows.previousWindow.start, endDate: windows.previousWindow.end },
    daily: { ...base, startDate: windows.window.start, endDate: windows.window.end, dimensions: ["date"], rowLimit: 400 },
    pages: { ...base, startDate: windows.window.start, endDate: windows.window.end, dimensions: ["page"], rowLimit: 50 },
  };
}

export async function loadSearchReport(days: TrendPeriod, now: Date = new Date()): Promise<ReportResult<SearchReport>> {
  const missing = missingSettings([...SEARCH_CONSOLE_SETTINGS]);
  if (missing.length) return { status: "not_configured", missing };
  const siteUrl = process.env.GSC_SITE_URL!.trim();
  const windows = searchWindows(days, now);

  // Keyed by period so an outage can fall back to the last good report, which carries its own window dates.
  return cachedReport(`gsc:${siteUrl}:${days}`, async () => {
    const auth = new googleAuth.JWT({
      email: process.env.GA_CLIENT_EMAIL!.trim(),
      key: reportingKey(),
      scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
    });
    const client = searchconsole({ version: "v1", auth });
    const queries = searchQueries(windows);
    const run = (requestBody: searchconsole_v1.Schema$SearchAnalyticsQueryRequest) =>
      client.searchanalytics.query({ siteUrl, requestBody }, { timeout: REPORT_TIMEOUT_MS }).then((response) => response.data.rows ?? []);
    const [current, previous, daily, pages] = await Promise.all([run(queries.current), run(queries.previous), run(queries.daily), run(queries.pages)]);
    return parseSearchRows(siteUrl, days, windows, { current, previous, daily, pages });
  });
}

export function searchConsoleReportUrl(siteUrl: string): string {
  return `https://search.google.com/search-console/performance/search-analytics?resource_id=${encodeURIComponent(siteUrl)}`;
}
