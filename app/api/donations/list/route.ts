// app/api/donations/list/route.ts
//
// Admin-only. Paginated donation records with confirmed totals per currency,
// built from the shared reporting definition in lib/admin/donation-reporting.ts
// (the same one the admin Donations page, Overview and export use).
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/monitoring/logger";
import { metrics } from "@/lib/monitoring/metrics";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { boundedIntParam } from "@/lib/validations/query";
import {
  DONATION_PAGE_SIZE,
  buildDonationWhere,
  countNeedsReconciliation,
  listDonations,
  parseDonationFilter,
  summarizeConfirmedGifts,
  toCurrencyTotalDTO,
  toDonationReportDTO,
} from "@/lib/admin/donation-reporting";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const start = Date.now();
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const parsed = parseDonationFilter((key) => searchParams.get(key));
  if (!parsed.ok) {
    return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  }

  const pageSize = boundedIntParam(searchParams.get("limit"), { fallback: DONATION_PAGE_SIZE, min: 1, max: 100 });
  // `offset` is still accepted from older callers; `page` wins when both are given.
  const offset = boundedIntParam(searchParams.get("offset"), { fallback: 0, min: 0, max: 1_000_000 });
  const page = boundedIntParam(searchParams.get("page"), {
    fallback: Math.floor(offset / pageSize) + 1,
    min: 1,
    max: 10_000,
  });

  try {
    const where = buildDonationWhere(parsed.filter);
    const [result, totals, needsReconciliation] = await Promise.all([
      listDonations(parsed.filter, page, pageSize),
      summarizeConfirmedGifts(where),
      countNeedsReconciliation(where),
    ]);

    metrics.collect("admin_donation_list_view", 1, "count");
    metrics.collect("admin_donation_list_latency", Date.now() - start, "ms");
    logger.info("Admin accessed donation list", { count: result.rows.length });

    return NextResponse.json({
      success: true,
      data: result.rows.map(toDonationReportDTO),
      meta: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        pageCount: result.pageCount,
        // Never one mixed-currency figure: one entry per currency.
        confirmedTotals: totals.map(toCurrencyTotalDTO),
        needsReconciliation,
      },
    });
  } catch (error) {
    logger.error("Admin donation list fetch failed", { error: error instanceof Error ? error.name : "Unknown error" });
    return NextResponse.json({ success: false, error: "Failed to fetch data" }, { status: 500 });
  }
}
