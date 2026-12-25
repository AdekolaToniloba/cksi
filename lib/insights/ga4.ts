// lib/insights/ga4.ts
//
// Read-only GA4 Data API report for Traffic & SEO. Period totals come from
// GA4 itself (users are never summed across days). Dates are in the GA4
// property's own time zone. Counts depend on the GTM container forwarding
// consented page views to this property; see ANALYTICS.md.
import "server-only";
import { analyticsdata, auth as googleAuth, type analyticsdata_v1beta } from "@googleapis/analyticsdata";
import type { TrendPeriod } from "@/lib/admin/time";
import { reportablePath } from "@/lib/insights/paths";
import { cachedReport, missingSettings, REPORT_TIMEOUT_MS, reportingKey, type ReportResult } from "@/lib/insights/report";

export const GA4_SETTINGS = ["GA_PROPERTY_ID", "GA_CLIENT_EMAIL", "GA_PRIVATE_KEY"] as const;

export type TrafficTotals = { activeUsers: number; sessions: number; views: number };

export type TrafficReport = {
  propertyId: string;
  days: TrendPeriod;
  /** First and last date GA4 returned for the current period (property time zone). */
  firstDate: string | null;
  lastDate: string | null;
  current: TrafficTotals;
  previous: TrafficTotals;
  daily: { date: string; views: number; activeUsers: number }[];
  topPages: { path: string; views: number }[];
  channels: { channel: string; sessions: number }[];
};

type Report = analyticsdata_v1beta.Schema$RunReportResponse;

const number = (value: string | null | undefined) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};
const gaDate = (value: string) => `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;

export function ga4Requests(days: TrendPeriod): analyticsdata_v1beta.Schema$RunReportRequest[] {
  const current = { startDate: `${days}daysAgo`, endDate: "yesterday", name: "current" };
  const previous = { startDate: `${days * 2}daysAgo`, endDate: `${days + 1}daysAgo`, name: "previous" };
  return [
    { dateRanges: [current, previous], metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }] },
    {
      dateRanges: [current],
      dimensions: [{ name: "date" }],
      metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
      limit: "400",
    },
    {
      dateRanges: [current],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: "50",
    },
    {
      dateRanges: [current],
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: "10",
    },
  ];
}

function totalsFor(report: Report | undefined, rangeName: string): TrafficTotals {
  const rangeIndex = report?.dimensionHeaders?.findIndex((header) => header.name === "dateRange") ?? -1;
  const row = report?.rows?.find((candidate) => rangeIndex < 0 || candidate.dimensionValues?.[rangeIndex]?.value === rangeName);
  const metric = (i: number) => number(row?.metricValues?.[i]?.value);
  return { activeUsers: metric(0), sessions: metric(1), views: metric(2) };
}

export function parseGa4Reports(propertyId: string, days: TrendPeriod, reports: Report[]): TrafficReport {
  const [totals, daily, pages, channels] = reports;
  const dailyRows = (daily?.rows ?? []).map((row) => ({
    date: gaDate(row.dimensionValues?.[0]?.value ?? ""),
    views: number(row.metricValues?.[0]?.value),
    activeUsers: number(row.metricValues?.[1]?.value),
  })).filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date));

  const pageViews = new Map<string, number>();
  for (const row of pages?.rows ?? []) {
    const path = reportablePath(row.dimensionValues?.[0]?.value);
    if (path) pageViews.set(path, (pageViews.get(path) ?? 0) + number(row.metricValues?.[0]?.value));
  }

  return {
    propertyId,
    days,
    firstDate: dailyRows[0]?.date ?? null,
    lastDate: dailyRows.at(-1)?.date ?? null,
    current: totalsFor(totals, "current"),
    previous: totalsFor(totals, "previous"),
    daily: dailyRows,
    topPages: [...pageViews].map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 10),
    channels: (channels?.rows ?? []).map((row) => ({
      channel: row.dimensionValues?.[0]?.value || "Unassigned",
      sessions: number(row.metricValues?.[0]?.value),
    })),
  };
}

export async function loadTrafficReport(days: TrendPeriod): Promise<ReportResult<TrafficReport>> {
  const missing = missingSettings([...GA4_SETTINGS]);
  if (missing.length) return { status: "not_configured", missing };
  const propertyId = process.env.GA_PROPERTY_ID!.trim().replace(/^properties\//, "");

  return cachedReport(`ga4:${propertyId}:${days}`, async () => {
    const auth = new googleAuth.JWT({
      email: process.env.GA_CLIENT_EMAIL!.trim(),
      key: reportingKey(),
      scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
    });
    const client = analyticsdata({ version: "v1beta", auth });
    const response = await client.properties.batchRunReports(
      { property: `properties/${propertyId}`, requestBody: { requests: ga4Requests(days) } },
      { timeout: REPORT_TIMEOUT_MS },
    );
    return parseGa4Reports(propertyId, days, response.data.reports ?? []);
  });
}

export function ga4ReportUrl(propertyId: string): string {
  return `https://analytics.google.com/analytics/web/#/p${encodeURIComponent(propertyId)}/reports/intelligenthome`;
}
