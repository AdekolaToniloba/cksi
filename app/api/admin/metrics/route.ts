// app/api/admin/metrics/route.ts - Fixed version
import { NextRequest, NextResponse } from "next/server";
import { metrics } from "@/lib/monitoring/metrics";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { logger } from "@/lib/monitoring/logger";
import { getClientIP } from "@/lib/utils/ip";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";

export async function GET(request: NextRequest) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;

  const ip = getClientIP(request); // Use helper function
  const url = new URL(request.url);
  const metricName = url.searchParams.get("name");
  const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "100", 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), 1000)
    : 100;

  // Rate limiting
  const rateLimit = await checkRateLimit(RATE_LIMITS.metrics, ip);

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: rateLimitHeaders(rateLimit) }
    );
  }

  try {
    const metricsData = metrics.getMetrics(metricName || undefined, limit);

    logger.info("Metrics requested", {
      ip,
      metricName,
      limit,
      count: metricsData.length,
    });

    return NextResponse.json({
      success: true,
      data: metricsData,
      meta: {
        count: metricsData.length,
        limit,
        metricName: metricName || "all",
      },
    });
  } catch (error) {
    logger.error("Failed to get metrics", { error, ip });

    return NextResponse.json(
      { error: "Failed to get metrics" },
      { status: 500 }
    );
  }
}
