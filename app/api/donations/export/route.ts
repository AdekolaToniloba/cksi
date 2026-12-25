// app/api/donations/export/route.ts
//
// Admin-only, rate-limited, audited export of donation records. Uses the shared
// filters and classification from lib/admin/donation-reporting.ts, so an export
// contains exactly the records the Donations list shows for the same filters.
import { NextRequest, NextResponse } from "next/server";
import { toCsv } from "@/lib/csv";
import { getCurrentAdmin, requireAdminAuthAPI } from "@/lib/auth-helpers";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { logger } from "@/lib/monitoring/logger";
import { recordAudit } from "@/lib/admin/actions";
import { formatLagosDateTime } from "@/lib/admin/time";
import {
  CLASSIFICATION_LABELS,
  MAX_EXPORT_ROWS,
  classifyDonation,
  exportDonations,
  parseDonationFilter,
  paymentEnvironment,
  reportAmount,
  toDonationReportDTO,
} from "@/lib/admin/donation-reporting";

export const dynamic = "force-dynamic";

const CSV_HEADERS = [
  "Created (Lagos)",
  "Confirmed (Lagos)",
  "Donor Name",
  "Email",
  "Phone",
  "Amount",
  "Currency",
  "Exact amount recorded",
  "Status",
  "Counted as confirmed gift",
  "Provider",
  "Method",
  "Environment",
  "Type",
  "Reference",
  "Anonymous",
];

export async function GET(request: NextRequest) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Admin access required." }, { status: 403 });
  }

  const rateLimit = await checkRateLimit(RATE_LIMITS.export, getClientIP(request));
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: rateLimitHeaders(rateLimit) });
  }

  const { searchParams } = new URL(request.url);
  const parsed = parseDonationFilter((key) => searchParams.get(key));
  if (!parsed.ok) {
    return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  }
  const format = searchParams.get("format") === "json" ? "json" : "csv";
  const { filter } = parsed;

  try {
    const rows = await exportDonations(filter);

    await recordAudit({
      actorId: admin.id,
      action: "donation.export",
      targetType: "Donation",
      targetId: "export",
      details: {
        format,
        count: rows.length,
        filters: {
          status: filter.status ?? null,
          currency: filter.currency ?? null,
          from: filter.from ?? null,
          to: filter.to ?? null,
          review: filter.review,
        },
      },
    });

    if (format === "json") {
      return NextResponse.json({
        success: true,
        data: rows.map(toDonationReportDTO),
        count: rows.length,
        filters: filter,
      });
    }

    const csv = toCsv([
      CSV_HEADERS,
      ...rows.map((row) => {
        const amount = reportAmount(row);
        return [
          formatLagosDateTime(row.createdAt),
          row.confirmedAt ? formatLagosDateTime(row.confirmedAt) : "",
          row.donorName || "Anonymous",
          row.donorEmail,
          row.donorPhone || "",
          amount.amount,
          row.currency,
          amount.exact ? "Yes" : "No",
          row.status,
          CLASSIFICATION_LABELS[classifyDonation(row)],
          row.provider,
          row.method ?? "",
          paymentEnvironment(row),
          row.donationType.replace("_", " "),
          row.paymentReference,
          row.isAnonymous ? "Yes" : "No",
        ];
      }),
    ]);

    const filename = `cksi-donations-${filter.from ?? "all"}-to-${filter.to ?? "all"}.csv`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Export-Limit": MAX_EXPORT_ROWS.toString(),
        "X-Export-Count": rows.length.toString(),
      },
    });
  } catch (error) {
    logger.error("Donation export failed", { error: error instanceof Error ? error.name : "Unknown error" });
    return NextResponse.json({ success: false, error: "Failed to export donations" }, { status: 500 });
  }
}
