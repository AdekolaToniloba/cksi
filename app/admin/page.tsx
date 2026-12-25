// app/admin/page.tsx
//
// Overview: "Who needs attention today?" first, then trends for CKSI's own
// records. Server-rendered behind the admin check; each panel loads and fails
// on its own, and a failed query is shown as unavailable, never as zero.
import { Suspense } from "react";
import Link from "next/link";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { formatMinor } from "@/lib/money";
import { settle } from "@/lib/admin/settle";
import { formatChange, formatCount, humanize } from "@/lib/admin/format";
import { TREND_PERIODS, formatLagosDateTime, formatLagosDay, parseTrendPeriod, reportingWindow, type ReportingWindow, type TrendPeriod } from "@/lib/admin/time";
import { compare, loadApplicationTrend, loadAttention, loadEnquiryTrend, loadGivingTrend } from "@/lib/admin/overview";
import { TOPIC_LABELS } from "@/lib/admin/inbox";
import { loadSearchReport } from "@/lib/insights/search-console";
import { ReportState, fetchedLabel } from "@/components/admin/report-source";
import { AdminPageHeader, EmptyState, Notice, Panel, PanelSkeleton, PeriodPicker, Unavailable } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type OverviewProps = { searchParams: Promise<{ days?: string | string[]; notice?: string | string[] }> };

export default async function AdminOverviewPage({ searchParams }: OverviewProps) {
  await requireAdminAuth();
  const params = await searchParams;
  const raw = params.days;
  const window = reportingWindow(parseTrendPeriod(Array.isArray(raw) ? raw[0] : raw));
  const publishingNotice = params.notice === "publishing";

  return (
    <div>
      <AdminPageHeader title="Overview" description="Outstanding work first, then how the last few weeks compare with the period before." />
      {publishingNotice && (
        <Notice kind="info">
          The blog, gallery, media and homepage editors have been retired. Published stories, albums and pages stay online
          unchanged. New public content is added by the site&apos;s engineers; send them the text and photos you want published.
        </Notice>
      )}

      <section aria-labelledby="attention-heading" className="mb-10">
        <h3 id="attention-heading" className="mb-3 text-lg font-semibold">
          Needs attention
        </h3>
        <Suspense fallback={<PanelSkeleton title="Loading outstanding work" rows={4} />}>
          <AttentionList />
        </Suspense>
      </section>

      <section aria-labelledby="trends-heading">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 id="trends-heading" className="text-lg font-semibold">
              Trends
            </h3>
            <p className="text-sm text-muted-foreground">
              {formatLagosDay(window.firstDay)} to {formatLagosDay(window.lastDay)} (complete days, Africa/Lagos), compared with the{" "}
              {window.days} days before.
            </p>
          </div>
          <PeriodPicker current={window.days} basePath="/admin" periods={TREND_PERIODS} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Suspense fallback={<PanelSkeleton title="Confirmed giving" />}>
            <GivingPanel window={window} />
          </Suspense>
          <Suspense fallback={<PanelSkeleton title="Volunteer applications" />}>
            <ApplicationsPanel window={window} />
          </Suspense>
          <Suspense fallback={<PanelSkeleton title="Enquiries" />}>
            <EnquiriesPanel window={window} />
          </Suspense>
          <Suspense fallback={<PanelSkeleton title="Google Search" />}>
            <SearchSummaryPanel days={window.days} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}

async function AttentionList() {
  const items = await loadAttention();
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.key}>
          <Link
            href={item.href}
            className="block h-full rounded-lg border bg-card p-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="block text-sm font-medium">{item.label}</span>
            {item.count === null ? (
              <span className="mt-2 block text-sm text-amber-800">Count unavailable. Open the list to check.</span>
            ) : (
              <span className={cn("mt-1 block text-3xl font-semibold tabular-nums", item.count > 0 ? "text-foreground" : "text-muted-foreground")}>
                {formatCount(item.count)}
              </span>
            )}
            <span className="mt-1 block text-xs text-muted-foreground">{item.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function GivingPanel({ window }: { window: ReportingWindow }) {
  const result = await settle("overview.giving", () => loadGivingTrend(window));
  const title = "Confirmed giving";
  const footer =
    "Each completed gift is counted once, on its confirmation date. Verified bank transfers and live card gifts are included; sandbox payments, unverified transfer notices, failures and retries are not. Currencies are never added together.";
  if (!result.ok) {
    return (
      <Panel title={title}>
        <Unavailable>Giving figures could not be loaded. Donation records are unaffected; try again shortly.</Unavailable>
      </Panel>
    );
  }
  const { current, previous, needsReconciliation } = result.value;
  const currencies = Array.from(new Set([...current, ...previous].map((t) => t.currency)));
  const find = (list: typeof current, currency: string) => list.find((t) => t.currency === currency);

  return (
    <Panel title={title} footer={footer}>
      {currencies.length === 0 ? (
        <EmptyState>No confirmed gifts in this period or the one before.</EmptyState>
      ) : (
        <table className="w-full text-sm">
          <caption className="sr-only">Confirmed gifts by currency, this period and the previous period</caption>
          <thead>
            <tr className="text-left text-muted-foreground">
              <th scope="col" className="pb-2 font-medium">Currency</th>
              <th scope="col" className="pb-2 font-medium">Gifts</th>
              <th scope="col" className="pb-2 font-medium">Amount</th>
              <th scope="col" className="pb-2 font-medium">Change in gifts</th>
            </tr>
          </thead>
          <tbody>
            {currencies.map((currency) => {
              const now = find(current, currency);
              const before = find(previous, currency);
              return (
                <tr key={currency} className="border-t">
                  <th scope="row" className="py-2 text-left font-medium">{currency}</th>
                  <td className="py-2 tabular-nums">{formatCount(now?.count ?? 0)}</td>
                  <td className="py-2 tabular-nums">
                    {formatMinor(now?.amountMinor ?? 0n, currency)}
                    <span className="block text-xs text-muted-foreground">before: {formatMinor(before?.amountMinor ?? 0n, currency)}</span>
                  </td>
                  <td className="py-2 tabular-nums">{formatChange(compare(now?.count ?? 0, before?.count ?? 0))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {needsReconciliation > 0 && (
        <p className="mt-3 text-sm text-amber-800">
          {formatCount(needsReconciliation)} older completed {needsReconciliation === 1 ? "record lacks" : "records lack"} an exact amount or
          confirmation date and {needsReconciliation === 1 ? "is" : "are"} not counted above.{" "}
          <Link className="underline" href="/admin/donations?status=COMPLETED">
            Review in Donations
          </Link>
          .
        </p>
      )}
    </Panel>
  );
}

async function ApplicationsPanel({ window }: { window: ReportingWindow }) {
  const result = await settle("overview.applications", () => loadApplicationTrend(window));
  const title = "Volunteer applications";
  if (!result.ok) {
    return (
      <Panel title={title}>
        <Unavailable>Application figures could not be loaded. Try again shortly.</Unavailable>
      </Panel>
    );
  }
  const trend = result.value;
  return (
    <Panel
      title={title}
      description={`${formatCount(trend.current)} received · ${formatChange(compare(trend.current, trend.previous))} on the previous ${window.days} days`}
      footer="Distinct saved applications by the date they were received. Status and capacity are shown as they are today for that group."
    >
      {trend.current === 0 ? (
        <EmptyState>No applications were received in this period.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Breakdown label="Current status" rows={trend.byStatus.map((r) => ({ name: humanize(r.status), count: r.count }))} />
          <Breakdown label="Capacity" rows={trend.byCapacity.map((r) => ({ name: humanize(r.capacity), count: r.count }))} />
        </div>
      )}
      <p className="mt-3 text-sm">
        <Link className="underline" href="/admin/volunteers">
          Open Volunteers
        </Link>
      </p>
    </Panel>
  );
}

function Breakdown({ label, rows }: { label: string; rows: { name: string; count: number }[] }) {
  return (
    <div>
      <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</h4>
      <ul className="space-y-1 text-sm">
        {rows.map((row) => (
          <li key={row.name} className="flex justify-between gap-2">
            <span>{row.name}</span>
            <span className="tabular-nums">{formatCount(row.count)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function EnquiriesPanel({ window }: { window: ReportingWindow }) {
  const result = await settle("overview.enquiries", () => loadEnquiryTrend(window));
  const title = "Enquiries";
  if (!result.ok) {
    return (
      <Panel title={title}>
        <Unavailable>Enquiry figures could not be loaded. Try again shortly.</Unavailable>
      </Panel>
    );
  }
  const trend = result.value;
  const footer = trend.inboxStartedAt
    ? `Messages saved to the inbox since ${formatLagosDateTime(trend.inboxStartedAt)}. Earlier messages are in the historic Google Sheet and are not counted.`
    : "The inbox has no messages yet. Until contact intake is switched to the inbox, messages go to the Google Sheet and are not counted here.";
  return (
    <Panel
      title={title}
      description={`${formatCount(trend.current)} received · ${formatChange(compare(trend.current, trend.previous))} on the previous ${window.days} days`}
      footer={footer}
    >
      {trend.current === 0 ? (
        <EmptyState>No enquiries were received in this period.</EmptyState>
      ) : (
        <Breakdown label="Topic" rows={trend.byTopic.map((r) => ({ name: TOPIC_LABELS[r.topic], count: r.count }))} />
      )}
      <p className="mt-3 text-sm">
        <Link className="underline" href="/admin/inbox">
          Open Inbox
        </Link>
      </p>
    </Panel>
  );
}

/** Search summary from the same cached Search Console report as Traffic & SEO. */
async function SearchSummaryPanel({ days }: { days: TrendPeriod }) {
  const result = await loadSearchReport(days);
  return (
    <Panel
      title="Google Search"
      description={result.status === "ready" || result.status === "stale"
        ? `${formatLagosDay(result.data.window.start)} to ${formatLagosDay(result.data.window.end)} (Pacific dates, final data)`
        : undefined}
      footer={fetchedLabel(result) ?? undefined}
    >
      <ReportState
        result={result}
        connectTitle="Connect Search Console"
        connectSteps={<p>See Traffic &amp; SEO for the two setup steps.</p>}
      >
        {(data) => (
          <p className="text-sm">
            <span className="text-2xl font-semibold tabular-nums">{formatCount(data.current.clicks)}</span> clicks from{" "}
            <span className="tabular-nums">{formatCount(data.current.impressions)}</span> impressions ·{" "}
            {formatChange(compare(data.current.clicks, data.previous.clicks))} clicks on the previous {days} days
          </p>
        )}
      </ReportState>
      <p className="mt-3 text-sm">
        <Link className="underline" href={days === 28 ? "/admin/insights" : `/admin/insights?days=${days}`}>
          Open Traffic &amp; SEO
        </Link>
      </p>
    </Panel>
  );
}
