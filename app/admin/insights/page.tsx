// app/admin/insights/page.tsx
//
// Traffic & SEO: Google Search performance, site traffic, CKSI's own
// completions and technical SEO checks. Server-rendered behind the admin
// check. Google reports are read-only, cached as aggregates for up to six
// hours, and each panel fails on its own. Nothing here attributes a visit to
// a donation, enquiry or application.
import { Suspense } from "react";
import Link from "next/link";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { settle } from "@/lib/admin/settle";
import { formatChange, formatCount } from "@/lib/admin/format";
import { compare, loadApplicationTrend, loadEnquiryTrend, loadGivingTrend } from "@/lib/admin/overview";
import { TREND_PERIODS, formatLagosDay, parseTrendPeriod, reportingWindow, type ReportingWindow, type TrendPeriod } from "@/lib/admin/time";
import { ga4ReportUrl, loadTrafficReport } from "@/lib/insights/ga4";
import { loadSearchReport, searchConsoleReportUrl } from "@/lib/insights/search-console";
import { EXCLUDED_ROUTES, registryReport } from "@/lib/seo-registry";
import { AdminPageHeader, DailyBars, EmptyState, Panel, PanelSkeleton, PeriodPicker, Unavailable } from "@/components/admin/admin-ui";
import { ReportState, fetchedLabel } from "@/components/admin/report-source";

export const dynamic = "force-dynamic";

type InsightsProps = { searchParams: Promise<{ days?: string | string[] }> };

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

export default async function InsightsPage({ searchParams }: InsightsProps) {
  await requireAdminAuth();
  const raw = (await searchParams).days;
  const days = parseTrendPeriod(Array.isArray(raw) ? raw[0] : raw);
  const window = reportingWindow(days);

  return (
    <div>
      <AdminPageHeader
        title="Traffic & SEO"
        description="How people find and use the public site, from Google's own reports, next to CKSI's recorded completions. Each source keeps its own dates."
        actions={<PeriodPicker current={days} basePath="/admin/insights" periods={TREND_PERIODS} />}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <Suspense fallback={<PanelSkeleton title="Google Search" rows={5} />}>
          <SearchPanel days={days} />
        </Suspense>
        <Suspense fallback={<PanelSkeleton title="Site traffic" rows={5} />}>
          <TrafficPanel days={days} />
        </Suspense>
        <Suspense fallback={<PanelSkeleton title="Recorded completions" />}>
          <CompletionsPanel window={window} />
        </Suspense>
        <Suspense fallback={<PanelSkeleton title="Technical SEO" />}>
          <TechnicalPanel />
        </Suspense>
      </div>
    </div>
  );
}

function Metric({ label, value, change }: { label: string; value: string; change?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      {change && <dd className="text-xs text-muted-foreground">{change}</dd>}
    </div>
  );
}

function PathTable({ caption, rows, columns }: { caption: string; rows: { path: string; values: number[] }[]; columns: string[] }) {
  if (rows.length === 0) return <EmptyState>No public pages to list for this period.</EmptyState>;
  return (
    <table className="mt-4 w-full text-sm">
      <caption className="mb-1 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">{caption}</caption>
      <thead>
        <tr className="text-left text-muted-foreground">
          <th scope="col" className="py-1 font-medium">Page</th>
          {columns.map((column) => (
            <th key={column} scope="col" className="py-1 text-right font-medium">{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.path} className="border-t">
            <td className="max-w-0 truncate py-1.5 pr-2">
              <a className="underline-offset-2 hover:underline" href={row.path} target="_blank" rel="noreferrer">{row.path}</a>
            </td>
            {row.values.map((value, index) => (
              <td key={columns[index]} className="py-1.5 text-right tabular-nums">{formatCount(value)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

async function SearchPanel({ days }: { days: TrendPeriod }) {
  const result = await loadSearchReport(days);
  return (
    <Panel
      title="Google Search"
      description={result.status === "ready" || result.status === "stale"
        ? `${formatLagosDay(result.data.window.start)} to ${formatLagosDay(result.data.window.end)} (Pacific dates, final data) vs the ${days} days before`
        : "Web search clicks, impressions, click-through rate and position from Search Console."}
      footer={
        <>
          Totals cover the whole property, so they can exceed the sum of the pages listed. Search terms are not shown.{" "}
          {fetchedLabel(result)}
          {(result.status === "ready" || result.status === "stale") && (
            <>
              {" · "}
              <a className="underline" href={searchConsoleReportUrl(result.data.siteUrl)} target="_blank" rel="noreferrer">Open in Search Console</a>
            </>
          )}
        </>
      }
    >
      <ReportState
        result={result}
        connectTitle="Connect Search Console"
        connectSteps={
          <ol className="list-decimal space-y-1 pl-5">
            <li>In Search Console, add the reporting service account (GA_CLIENT_EMAIL) as a restricted user of the verified cksi.org property.</li>
            <li>Set GSC_SITE_URL to that exact property, for example sc-domain:cksi.org, and redeploy.</li>
          </ol>
        }
      >
        {(data) => (
          <>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Metric label="Clicks" value={formatCount(data.current.clicks)} change={formatChange(compare(data.current.clicks, data.previous.clicks))} />
              <Metric label="Impressions" value={formatCount(data.current.impressions)} change={formatChange(compare(data.current.impressions, data.previous.impressions))} />
              <Metric label="Click-through rate" value={percent(data.current.ctr)} change={`before: ${percent(data.previous.ctr)}`} />
              <Metric
                label="Average position"
                value={data.current.position === null ? "—" : data.current.position.toFixed(1)}
                change={data.previous.position === null ? undefined : `before: ${data.previous.position.toFixed(1)}`}
              />
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              {data.dataThrough ? `Final data through ${formatLagosDay(data.dataThrough)}.` : "No final data in this window yet."}
            </p>
            <DailyBars label="Clicks" unit="clicks" rows={data.daily.map((row) => ({ date: row.date, value: row.clicks }))} formatDate={formatLagosDay} />
            <PathTable
              caption="Leading landing pages"
              columns={["Clicks", "Impressions"]}
              rows={data.topPages.map((row) => ({ path: row.path, values: [row.clicks, row.impressions] }))}
            />
          </>
        )}
      </ReportState>
    </Panel>
  );
}

async function TrafficPanel({ days }: { days: TrendPeriod }) {
  const result = await loadTrafficReport(days);
  return (
    <Panel
      title="Site traffic"
      description={result.status === "ready" || result.status === "stale"
        ? `${result.data.firstDate ? formatLagosDay(result.data.firstDate) : "—"} to ${result.data.lastDate ? formatLagosDay(result.data.lastDate) : "—"} (GA4 property time zone) vs the ${days} days before`
        : "Visitors, sessions, page views, top pages and channels from Google Analytics 4."}
      footer={
        <>
          Only visitors who accept analytics cookies are counted, and only on public pages. Figures depend on the Tag Manager container
          forwarding page views to this GA4 property.{" "}
          {fetchedLabel(result)}
          {(result.status === "ready" || result.status === "stale") && (
            <>
              {" · "}
              <a className="underline" href={ga4ReportUrl(result.data.propertyId)} target="_blank" rel="noreferrer">Open in Google Analytics</a>
            </>
          )}
        </>
      }
    >
      <ReportState
        result={result}
        connectTitle="Connect Google Analytics"
        connectSteps={
          <ol className="list-decimal space-y-1 pl-5">
            <li>In GA4 property access management, give the reporting service account the Viewer role.</li>
            <li>Set GA_PROPERTY_ID, GA_CLIENT_EMAIL and GA_PRIVATE_KEY in the deployment, then redeploy.</li>
          </ol>
        }
      >
        {(data) => (
          <>
            <dl className="grid grid-cols-3 gap-4">
              <Metric label="Active users" value={formatCount(data.current.activeUsers)} change={formatChange(compare(data.current.activeUsers, data.previous.activeUsers))} />
              <Metric label="Sessions" value={formatCount(data.current.sessions)} change={formatChange(compare(data.current.sessions, data.previous.sessions))} />
              <Metric label="Page views" value={formatCount(data.current.views)} change={formatChange(compare(data.current.views, data.previous.views))} />
            </dl>
            <DailyBars label="Page views" unit="views" rows={data.daily.map((row) => ({ date: row.date, value: row.views }))} formatDate={formatLagosDay} />
            <PathTable caption="Top public pages" columns={["Views"]} rows={data.topPages.map((row) => ({ path: row.path, values: [row.views] }))} />
            {data.channels.length > 0 && (
              <table className="mt-4 w-full text-sm">
                <caption className="mb-1 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">Sessions by channel</caption>
                <tbody>
                  {data.channels.map((row) => (
                    <tr key={row.channel} className="border-t">
                      <th scope="row" className="py-1.5 text-left font-normal">{row.channel}</th>
                      <td className="py-1.5 text-right tabular-nums">{formatCount(row.sessions)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </ReportState>
    </Panel>
  );
}

async function CompletionsPanel({ window }: { window: ReportingWindow }) {
  const [enquiries, applications, giving] = await Promise.all([
    settle("insights.enquiries", () => loadEnquiryTrend(window)),
    settle("insights.applications", () => loadApplicationTrend(window)),
    settle("insights.giving", () => loadGivingTrend(window)),
  ]);
  const row = (label: string, value: { current: number; previous: number } | null, href: string) => (
    <tr className="border-t">
      <th scope="row" className="py-2 text-left font-normal">
        <Link className="underline-offset-2 hover:underline" href={href}>{label}</Link>
      </th>
      <td className="py-2 text-right tabular-nums">{value ? formatCount(value.current) : "Unavailable"}</td>
      <td className="py-2 text-right text-muted-foreground tabular-nums">{value ? formatChange(compare(value.current, value.previous)) : "—"}</td>
    </tr>
  );
  const gifts = giving.ok
    ? {
        current: giving.value.current.reduce((sum, total) => sum + total.count, 0),
        previous: giving.value.previous.reduce((sum, total) => sum + total.count, 0),
      }
    : null;
  return (
    <Panel
      title="Recorded completions"
      description={`${formatLagosDay(window.firstDay)} to ${formatLagosDay(window.lastDay)} (Africa/Lagos) vs the ${window.days} days before`}
      footer="Counted from CKSI's database. These are real submissions and confirmed gifts; they are not linked to particular visits or searches."
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th scope="col" className="pb-2 font-medium">Record</th>
            <th scope="col" className="pb-2 text-right font-medium">This period</th>
            <th scope="col" className="pb-2 text-right font-medium">Change</th>
          </tr>
        </thead>
        <tbody>
          {row("Enquiries saved to the inbox", enquiries.ok ? enquiries.value : null, "/admin/inbox")}
          {row("Volunteer applications", applications.ok ? applications.value : null, "/admin/volunteers")}
          {row("Confirmed gifts (all currencies, by count)", gifts, "/admin/donations?status=COMPLETED")}
        </tbody>
      </table>
    </Panel>
  );
}

async function TechnicalPanel() {
  const report = registryReport();
  const records = await settle("insights.records", async () => {
    const [posts, events] = await Promise.all([
      prisma.blogPost.count({ where: { status: "PUBLISHED" } }),
      prisma.galleryEvent.count({ where: { isPublished: true } }),
    ]);
    return { posts, events };
  });
  const issues = [
    ...report.unclassified.map((path) => `${path} is neither in the sitemap registry nor deliberately excluded`),
    ...report.unknownPaths.map((path) => `${path} is listed for search but has no designed route`),
    ...report.missingMetadata.map((path) => `${path} is missing a title or description`),
    ...report.duplicateTitles.map((title) => `Title used more than once: ${title}`),
    ...report.duplicatePaths.map((path) => `${path} is listed twice`),
  ];
  return (
    <Panel
      title="Technical SEO"
      description="Checked against this deployment's page registries."
      footer={
        <>
          Rendered internal links, local files, canonical URLs and noindex tags are checked by the CI test suite on every change
          (tests/unit/lib/technical-seo.test.ts). Being in the sitemap does not mean Google has indexed a page.{" "}
          <a className="underline" href="/sitemap.xml" target="_blank" rel="noreferrer">View sitemap</a>
        </>
      }
    >
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-xs text-muted-foreground">Designed pages in sitemap</dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatCount(report.indexable)}</dd>
          <dd className="text-xs text-muted-foreground">
            {report.byKind.page} pages · {report.byKind.album} albums · {report.byKind.story} stories
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Historic posts</dt>
          <dd className="text-2xl font-semibold tabular-nums">{records.ok ? formatCount(records.value.posts) : "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Historic gallery events</dt>
          <dd className="text-2xl font-semibold tabular-nums">{records.ok ? formatCount(records.value.events) : "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Excluded utility pages</dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatCount(Object.keys(EXCLUDED_ROUTES).length)}</dd>
        </div>
      </dl>
      {!records.ok && <div className="mt-3"><Unavailable>Published record counts could not be loaded.</Unavailable></div>}
      {issues.length === 0 ? (
        <p className="mt-4 text-sm">No registry problems: every designed route is listed or deliberately excluded, with a unique title and description.</p>
      ) : (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-amber-900">
          {issues.map((issue) => <li key={issue}>{issue}</li>)}
        </ul>
      )}
    </Panel>
  );
}
