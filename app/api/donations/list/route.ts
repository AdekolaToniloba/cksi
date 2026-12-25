import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DonationStatus, type Prisma } from "@prisma/client";
import { logger } from "@/lib/monitoring/logger";
import { metrics } from "@/lib/monitoring/metrics";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { toDonationDTO } from "@/lib/donations/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const start = Date.now();
  try {
    // Task 3: Secure — only admins can view donation records
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const requestedLimit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const requestedOffset = Number.parseInt(searchParams.get("offset") || "0", 10);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), 100)
      : 20;
    const offset = Number.isFinite(requestedOffset) ? Math.max(requestedOffset, 0) : 0;

    const where: Prisma.DonationWhereInput = {};
    if (status && Object.values(DonationStatus).includes(status as DonationStatus)) {
      where.status = status as DonationStatus;
    }

    const [donations, total] = await Promise.all([
      prisma.donation.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.donation.count({ where }),
    ]);

    const totalRaised = await prisma.donation.aggregate({
      where: { status: "COMPLETED" },
      _sum: { amount: true },
    });

    // FIX: Use the metrics variable
    metrics.collect("admin_donation_list_view", 1, "count");
    metrics.collect("admin_donation_list_latency", Date.now() - start, "ms");

    logger.info("Admin accessed donation list", { count: donations.length });

    return NextResponse.json({
      success: true,
      data: donations.map(toDonationDTO),
      meta: {
        total,
        total_raised: totalRaised._sum.amount || 0,
        page: Math.floor(offset / limit) + 1,
      },
    });
  } catch (error) {
    logger.error("Admin donation list fetch failed", { error });
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
