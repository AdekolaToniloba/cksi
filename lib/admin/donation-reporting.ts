// lib/admin/donation-reporting.ts
//
// The one reporting definition for donations. The admin Overview, the
// Donations list, /api/donations/list and /api/donations/export all build their
// queries and totals from here, so the same filters always give the same
// records and the same totals.
//
// A "confirmed gift" is a donation that:
//   - is COMPLETED (only central reconciliation or a recorded bank statement
//     line can make it so; a donor's transfer notice never does),
//   - has an exact amount (`amountMinor`) and a confirmation date, and
//   - was not paid through a SANDBOX checkout.
// It is counted once, on its confirmation date, and amounts are summed per
// currency. NGN and USD are never added together.
// COMPLETED legacy rows without an exact amount or confirmation date are
// "needs reconciliation": they stay visible but are counted separately.
import "server-only";
import { DonationStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SUPPORTED_CURRENCIES, formatMinor, isSupportedCurrency, minorToMajorString, type SupportedCurrency } from "@/lib/money";
import { isIsoDate, lagosDateRange } from "@/lib/admin/time";

export const DONATION_PAGE_SIZE = 20;
export const MAX_EXPORT_ROWS = 5000;
const MAX_PAGE = 10_000;

export type DonationFilter = {
  status?: DonationStatus;
  currency?: SupportedCurrency;
  /** Inclusive Lagos calendar dates (YYYY-MM-DD). */
  from?: string;
  to?: string;
  /** Only donations with a payment attempt held for manual review. */
  review: boolean;
};

export type FilterParseResult =
  | { ok: true; filter: DonationFilter }
  | { ok: false; error: string; filter: DonationFilter };

type ParamReader = (key: string) => string | null;

/**
 * Validates donation filters from a query string. Unknown values are errors,
 * never silently widened to "all". `startDate`/`endDate` are accepted as
 * aliases for `from`/`to` so existing export links keep working.
 */
export function parseDonationFilter(get: ParamReader): FilterParseResult {
  const filter: DonationFilter = { review: false };
  const errors: string[] = [];

  const status = get("status");
  if (status && status !== "all") {
    if ((Object.values(DonationStatus) as string[]).includes(status)) filter.status = status as DonationStatus;
    else errors.push("Invalid status filter");
  }

  const currency = get("currency");
  if (currency && currency !== "all") {
    if (isSupportedCurrency(currency)) filter.currency = currency;
    else errors.push("Invalid currency filter");
  }

  const from = get("from") ?? get("startDate");
  const to = get("to") ?? get("endDate");
  for (const [key, value] of [["from", from], ["to", to]] as const) {
    if (!value) continue;
    // Older export links sent full ISO timestamps; keep only the calendar date.
    const day = value.slice(0, 10);
    if (isIsoDate(day)) filter[key] = day;
    else errors.push("Invalid date filter");
  }
  if (filter.from && filter.to && filter.from > filter.to) errors.push("The start date is after the end date");

  const review = get("review");
  if (review === "1" || review === "true") filter.review = true;

  if (errors.length > 0) return { ok: false, error: errors[0], filter: { review: false } };
  return { ok: true, filter };
}

export function filterToSearchParams(filter: DonationFilter, extra: Record<string, string> = {}): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.currency) params.set("currency", filter.currency);
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (filter.review) params.set("review", "1");
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  return params;
}

const SANDBOX_PAYMENT: Prisma.PaymentAttemptWhereInput = { environment: "SANDBOX", status: "SUCCEEDED" };

export const CONFIRMED_GIFT_WHERE: Prisma.DonationWhereInput = {
  status: "COMPLETED",
  amountMinor: { not: null },
  confirmedAt: { not: null },
  paymentAttempts: { none: SANDBOX_PAYMENT },
};

export const NEEDS_RECONCILIATION_WHERE: Prisma.DonationWhereInput = {
  status: "COMPLETED",
  paymentAttempts: { none: SANDBOX_PAYMENT },
  OR: [{ amountMinor: null }, { confirmedAt: null }],
};

export const REVIEW_REQUIRED_WHERE: Prisma.DonationWhereInput = {
  paymentAttempts: { some: { status: "REVIEW_REQUIRED" } },
};

/**
 * Date filters apply to the confirmation date of completed donations and to
 * the creation date of everything else (including completed legacy rows that
 * never recorded a confirmation date).
 */
export function buildDonationWhere(filter: DonationFilter): Prisma.DonationWhereInput {
  const conditions: Prisma.DonationWhereInput[] = [];
  if (filter.status) conditions.push({ status: filter.status });
  if (filter.currency) conditions.push({ currency: filter.currency });
  if (filter.review) conditions.push(REVIEW_REQUIRED_WHERE);

  const range = lagosDateRange(filter.from, filter.to);
  if (range.start || range.end) {
    const between = { ...(range.start && { gte: range.start }), ...(range.end && { lt: range.end }) };
    conditions.push({
      OR: [
        { status: "COMPLETED", confirmedAt: between },
        // Legacy completed rows without a confirmation date stay visible by creation date (they are not counted).
        { status: "COMPLETED", confirmedAt: null, createdAt: between },
        { status: { not: "COMPLETED" }, createdAt: between },
      ],
    });
  }
  return conditions.length > 0 ? { AND: conditions } : {};
}

export type GiftClassification = "confirmed" | "needs_reconciliation" | "sandbox" | "not_confirmed";

type ClassifiableDonation = {
  status: DonationStatus;
  amountMinor: bigint | null;
  confirmedAt: Date | null;
  paymentAttempts: { environment: string; status: string }[];
};

/** Row-level mirror of the where clauses above; tests keep the two in step. */
export function classifyDonation(donation: ClassifiableDonation): GiftClassification {
  if (donation.status !== "COMPLETED") return "not_confirmed";
  if (donation.paymentAttempts.some((a) => a.environment === "SANDBOX" && a.status === "SUCCEEDED")) return "sandbox";
  if (donation.amountMinor === null || donation.confirmedAt === null) return "needs_reconciliation";
  return "confirmed";
}

export type CurrencyTotal = { currency: string; count: number; amountMinor: bigint };

function currencyOrder(currency: string): number {
  const index = (SUPPORTED_CURRENCIES as readonly string[]).indexOf(currency);
  return index === -1 ? SUPPORTED_CURRENCIES.length : index;
}

/** Confirmed gifts within `where`, grouped by currency (never summed across currencies). */
export async function summarizeConfirmedGifts(where: Prisma.DonationWhereInput = {}): Promise<CurrencyTotal[]> {
  const groups = await prisma.donation.groupBy({
    by: ["currency"],
    where: { AND: [where, CONFIRMED_GIFT_WHERE] },
    _count: { _all: true },
    _sum: { amountMinor: true },
  });
  return groups
    .map((group) => ({ currency: group.currency, count: group._count._all, amountMinor: group._sum.amountMinor ?? 0n }))
    .sort((a, b) => currencyOrder(a.currency) - currencyOrder(b.currency) || a.currency.localeCompare(b.currency));
}

export async function countNeedsReconciliation(where: Prisma.DonationWhereInput = {}): Promise<number> {
  return prisma.donation.count({ where: { AND: [where, NEEDS_RECONCILIATION_WHERE] } });
}

export function giftCount(totals: CurrencyTotal[]): number {
  return totals.reduce((sum, total) => sum + total.count, 0);
}

export type CurrencyTotalDTO = { currency: string; count: number; amountMinor: string; amount: string; formatted: string };

export function toCurrencyTotalDTO(total: CurrencyTotal): CurrencyTotalDTO {
  return {
    currency: total.currency,
    count: total.count,
    amountMinor: total.amountMinor.toString(),
    amount: minorToMajorString(total.amountMinor),
    formatted: formatMinor(total.amountMinor, total.currency),
  };
}

const REPORT_SELECT = {
  id: true,
  donorName: true,
  donorEmail: true,
  donorPhone: true,
  amount: true,
  amountMinor: true,
  currency: true,
  status: true,
  provider: true,
  method: true,
  donationType: true,
  paymentReference: true,
  campaignId: true,
  isAnonymous: true,
  confirmedAt: true,
  createdAt: true,
  paymentAttempts: { select: { environment: true, status: true } },
} satisfies Prisma.DonationSelect;

export type DonationReportRow = Prisma.DonationGetPayload<{ select: typeof REPORT_SELECT }>;

/** Exact amount for display. Legacy rows without `amountMinor` fall back to the float, flagged as inexact. */
export function reportAmount(row: Pick<DonationReportRow, "amount" | "amountMinor" | "currency">) {
  const exact = row.amountMinor !== null;
  const minor = row.amountMinor ?? BigInt(Math.round(row.amount * 100));
  return { exact, minor, amount: minorToMajorString(minor), formatted: formatMinor(minor, row.currency) };
}

export type DonationPage = {
  rows: DonationReportRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export function clampPage(raw: string | null | undefined): number {
  const page = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(page) ? Math.min(Math.max(page, 1), MAX_PAGE) : 1;
}

export async function listDonations(filter: DonationFilter, page: number, pageSize = DONATION_PAGE_SIZE): Promise<DonationPage> {
  const where = buildDonationWhere(filter);
  const [total, rows] = await Promise.all([
    prisma.donation.count({ where }),
    prisma.donation.findMany({
      where,
      select: REPORT_SELECT,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { rows, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function exportDonations(filter: DonationFilter): Promise<DonationReportRow[]> {
  return prisma.donation.findMany({
    where: buildDonationWhere(filter),
    select: REPORT_SELECT,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: MAX_EXPORT_ROWS,
  });
}

export function paymentEnvironment(row: Pick<DonationReportRow, "provider" | "paymentAttempts">): "Sandbox" | "Live" | "—" {
  if (row.paymentAttempts.some((a) => a.environment === "SANDBOX")) return "Sandbox";
  if (row.paymentAttempts.length > 0) return "Live";
  return "—";
}

export const CLASSIFICATION_LABELS: Record<GiftClassification, string> = {
  confirmed: "Counted",
  needs_reconciliation: "Needs reconciliation",
  sandbox: "Sandbox, not counted",
  not_confirmed: "Not confirmed",
};

export type DonationReportDTO = {
  id: string;
  donorName: string | null;
  donorEmail: string;
  donorPhone: string | null;
  /** Exact amount in major units as a decimal string, e.g. "10000.00". */
  amountExact: string;
  /** False for legacy rows that only have the floating-point amount. */
  amountIsExact: boolean;
  currency: string;
  status: DonationStatus;
  provider: DonationReportRow["provider"];
  method: DonationReportRow["method"];
  environment: ReturnType<typeof paymentEnvironment>;
  classification: GiftClassification;
  paymentReference: string;
  isAnonymous: boolean;
  confirmedAt: string | null;
  createdAt: string;
};

export function toDonationReportDTO(row: DonationReportRow): DonationReportDTO {
  const amount = reportAmount(row);
  return {
    id: row.id,
    donorName: row.donorName,
    donorEmail: row.donorEmail,
    donorPhone: row.donorPhone,
    amountExact: amount.amount,
    amountIsExact: amount.exact,
    currency: row.currency,
    status: row.status,
    provider: row.provider,
    method: row.method,
    environment: paymentEnvironment(row),
    classification: classifyDonation(row),
    paymentReference: row.paymentReference,
    isAnonymous: row.isAnonymous,
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}
