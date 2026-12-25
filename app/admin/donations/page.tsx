// app/admin/donations/page.tsx
//
// Donations → Transactions. Server-rendered; filters live in the URL so a list,
// its totals and its export always describe the same records
// (lib/admin/donation-reporting.ts).
import Link from "next/link";
import { DonationStatus } from "@prisma/client";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { SUPPORTED_CURRENCIES } from "@/lib/money";
import { settle } from "@/lib/admin/settle";
import { formatCount, humanize, paymentMethodLabel } from "@/lib/admin/format";
import { formatLagosDateTime } from "@/lib/admin/time";
import {
  CLASSIFICATION_LABELS,
  buildDonationWhere,
  clampPage,
  classifyDonation,
  countNeedsReconciliation,
  filterToSearchParams,
  listDonations,
  parseDonationFilter,
  paymentEnvironment,
  reportAmount,
  summarizeConfirmedGifts,
  type DonationFilter,
} from "@/lib/admin/donation-reporting";
import { AdminPageHeader, DonationsTabs, EmptyState, Notice, Pagination, Panel, Unavailable } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMinor } from "@/lib/money";

export const dynamic = "force-dynamic";

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

const STATUS_BADGE: Record<DonationStatus, "default" | "secondary" | "destructive" | "outline"> = {
  COMPLETED: "default",
  PENDING: "secondary",
  FAILED: "destructive",
};

export default async function AdminDonationsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdminAuth();
  const query = await searchParams;
  const parsed = parseDonationFilter((key) => first(query[key]));
  const filter = parsed.filter;
  const page = clampPage(first(query.page));
  const where = buildDonationWhere(filter);

  const [list, totals, needsReconciliation] = await Promise.all([
    settle("donations.list", () => listDonations(filter, page)),
    settle("donations.totals", () => summarizeConfirmedGifts(where)),
    settle("donations.reconciliation", () => countNeedsReconciliation(where)),
  ]);

  const hrefFor = (target: number) => {
    const params = filterToSearchParams(filter, target > 1 ? { page: String(target) } : {});
    const search = params.toString();
    return search ? `/admin/donations?${search}` : "/admin/donations";
  };
  const exportHref = `/api/donations/export?${filterToSearchParams(filter).toString()}`;
  const filtered = Boolean(filter.status || filter.currency || filter.from || filter.to || filter.review);

  return (
    <div>
      <AdminPageHeader
        title="Donations"
        description="Card gifts, recorded bank transfers and legacy records. Totals are per currency and only include confirmed gifts."
        actions={
          <a
            href={exportHref}
            className="inline-flex items-center rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Export CSV{filtered ? " (filtered)" : ""}
          </a>
        }
      />
      <DonationsTabs active="transactions" />
      {!parsed.ok && <Notice kind="error">{parsed.error}. Showing all donations instead.</Notice>}

      <FilterForm filter={filter} />

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Panel title={filtered ? "Confirmed gifts matching these filters" : "Confirmed gifts, all time"}>
          {!totals.ok ? (
            <Unavailable>Totals could not be loaded.</Unavailable>
          ) : totals.value.length === 0 ? (
            <EmptyState>No confirmed gifts match.</EmptyState>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2">
              {totals.value.map((total) => (
                <div key={total.currency} className="rounded-md border p-3">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{total.currency}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{formatMinor(total.amountMinor, total.currency)}</dd>
                  <dd className="text-xs text-muted-foreground">
                    {formatCount(total.count)} gift{total.count === 1 ? "" : "s"}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>
        <Panel title="Needs reconciliation">
          {!needsReconciliation.ok ? (
            <Unavailable>This count could not be loaded.</Unavailable>
          ) : (
            <p className="text-sm">
              <span className="text-2xl font-semibold tabular-nums">{formatCount(needsReconciliation.value)}</span>{" "}
              completed {needsReconciliation.value === 1 ? "record has" : "records have"} no exact amount or confirmation date. They are listed
              below but left out of the totals until reconciled.
            </p>
          )}
        </Panel>
      </div>

      {!list.ok ? (
        <Unavailable>Donation records could not be loaded. Nothing has changed; try again shortly.</Unavailable>
      ) : list.value.rows.length === 0 ? (
        <EmptyState>{filtered ? "No donations match these filters." : "No donations have been recorded yet."}</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Created</TableHead>
                  <TableHead scope="col">Donor</TableHead>
                  <TableHead scope="col">Amount</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col">Counted</TableHead>
                  <TableHead scope="col">Method</TableHead>
                  <TableHead scope="col">Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.value.rows.map((row) => {
                  const amount = reportAmount(row);
                  const classification = classifyDonation(row);
                  const environment = paymentEnvironment(row);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatLagosDateTime(row.createdAt)}
                        {row.confirmedAt && (
                          <span className="block text-xs text-muted-foreground">confirmed {formatLagosDateTime(row.confirmedAt)}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="block font-medium">{row.isAnonymous ? "Anonymous" : row.donorName || "—"}</span>
                        <span className="block text-xs text-muted-foreground">{row.donorEmail}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {amount.formatted}
                        {!amount.exact && <span className="block text-xs text-amber-800">legacy amount, not exact</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[row.status]}>{humanize(row.status)}</Badge>
                        {row.paymentAttempts.some((a) => a.status === "REVIEW_REQUIRED") && (
                          <Badge variant="outline" className="ml-1 border-amber-400 text-amber-900">
                            Review
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{CLASSIFICATION_LABELS[classification]}</TableCell>
                      <TableCell className="text-xs">
                        {paymentMethodLabel(row.method, row.provider)}
                        {environment === "Sandbox" && <span className="block text-amber-800">Sandbox</span>}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{row.paymentReference}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pagination page={list.value.page} pageCount={list.value.pageCount} total={list.value.total} hrefFor={hrefFor} noun="donation" />
        </>
      )}
    </div>
  );
}

function FilterForm({ filter }: { filter: DonationFilter }) {
  const field = "flex flex-col gap-1 text-sm";
  const control = "h-9 rounded-md border bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <form method="get" action="/admin/donations" className="mb-6 flex flex-wrap items-end gap-3 rounded-md border p-4" aria-label="Filter donations">
      <label className={field}>
        Status
        <select name="status" defaultValue={filter.status ?? "all"} className={control}>
          <option value="all">All</option>
          {Object.values(DonationStatus).map((status) => (
            <option key={status} value={status}>
              {humanize(status)}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        Currency
        <select name="currency" defaultValue={filter.currency ?? "all"} className={control}>
          <option value="all">All</option>
          {SUPPORTED_CURRENCIES.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        From
        <input type="date" name="from" defaultValue={filter.from} className={control} />
      </label>
      <label className={field}>
        To
        <input type="date" name="to" defaultValue={filter.to} className={control} />
      </label>
      <label className="flex h-9 items-center gap-2 text-sm">
        <input type="checkbox" name="review" value="1" defaultChecked={filter.review} className="h-4 w-4" />
        Held for review only
      </label>
      <button type="submit" className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Apply
      </button>
      <Link href="/admin/donations" className="h-9 px-2 text-sm leading-9 underline">
        Clear
      </Link>
      <p className="basis-full text-xs text-muted-foreground">
        Dates are Africa/Lagos calendar days. Completed gifts are matched on their confirmation date; everything else (and older records without one) on the date it was created.
      </p>
    </form>
  );
}
