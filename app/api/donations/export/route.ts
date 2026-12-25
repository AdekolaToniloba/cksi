// app/api/donations/export/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";
import { toDonationDTO } from "@/lib/donations/serialize";
import { DonationStatus, type Prisma } from "@prisma/client";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";

const MAX_EXPORT_ROWS = 5000;

export async function GET(request: NextRequest) {
  try {
    // Task 2: Secure — only admins can export donation data (NDPR/GDPR compliance)
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;

    const rateLimit = await checkRateLimit(RATE_LIMITS.export, getClientIP(request));
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Too many requests." },
        { status: 429, headers: rateLimitHeaders(rateLimit) }
      );
    }

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const status = searchParams.get("status");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const format = searchParams.get("format") || "csv";

    // Build filters
    const where: Prisma.DonationWhereInput = {};

    if (status && status !== "all") {
      if (!Object.values(DonationStatus).includes(status as DonationStatus)) {
        return NextResponse.json(
          { success: false, error: "Invalid status filter" },
          { status: 400 }
        );
      }
      where.status = status as DonationStatus;
    }

    const parsedStart = startDate ? new Date(startDate) : null;
    const parsedEnd = endDate ? new Date(endDate) : null;
    if (
      (parsedStart && Number.isNaN(parsedStart.getTime())) ||
      (parsedEnd && Number.isNaN(parsedEnd.getTime()))
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid date filter" },
        { status: 400 }
      );
    }

    if (parsedStart || parsedEnd) {
      where.createdAt = {
        ...(parsedStart && { gte: parsedStart }),
        ...(parsedEnd && { lte: parsedEnd }),
      };
    }

    // Task 2: Hard cap to prevent Vercel timeout with large datasets
    const donations = await prisma.donation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: MAX_EXPORT_ROWS,
    });

    if (format === "csv") {
      // Generate CSV content
      const headers = [
        "Date",
        "Donor Name",
        "Email",
        "Phone",
        "Amount (₦)",
        "Currency",
        "Status",
        "Type",
        "Reference",
        "Campaign",
        "Anonymous",
      ];

      const csvContent = toCsv([
        headers,
        ...donations.map((donation) => [
          new Date(donation.createdAt).toLocaleDateString(),
          donation.donorName || "Anonymous",
          donation.donorEmail,
          donation.donorPhone || "",
          toDonationDTO(donation).amountExact,
          donation.currency,
          donation.status,
          donation.donationType.replace("_", " "),
          donation.paymentReference,
          donation.campaignId || "General Fund",
          donation.isAnonymous ? "Yes" : "No",
        ]),
      ]);

      // Generate filename with date range
      const startDateStr = startDate
        ? new Date(startDate).toISOString().split("T")[0]
        : "all";
      const endDateStr = endDate
        ? new Date(endDate).toISOString().split("T")[0]
        : "all";
      const filename = `cksi-donations-${startDateStr}-to-${endDateStr}.csv`;

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "X-Export-Limit": MAX_EXPORT_ROWS.toString(),
          "X-Export-Count": donations.length.toString(),
        },
      });
    }

    // Default to JSON if format is not CSV
    return NextResponse.json({
      success: true,
      data: donations.map(toDonationDTO),
      count: donations.length,
      filters: {
        status,
        startDate,
        endDate,
      },
    });
  } catch (error) {
    console.error("Error exporting donations:", error);
    return NextResponse.json(
      { success: false, error: "Failed to export donations" },
      { status: 500 }
    );
  }
}
