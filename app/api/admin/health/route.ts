// app/api/admin/health/route.ts - Fixed version
import { NextRequest, NextResponse } from "next/server";
import { getHealthStatus } from "@/lib/monitoring/health";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { logger } from "@/lib/monitoring/logger";
import { getClientIP } from "@/lib/utils/ip";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { timingSafeEqual } from "crypto";

// Uptime monitors may authenticate with HEALTH_CHECK_TOKEN instead of an admin session.
function hasValidHealthToken(request: NextRequest): boolean {
  const expected = process.env.HEALTH_CHECK_TOKEN;
  const header = request.headers.get("authorization");
  if (!expected || !header?.startsWith("Bearer ")) return false;

  const provided = Buffer.from(header.slice("Bearer ".length));
  const wanted = Buffer.from(expected);
  return provided.length === wanted.length && timingSafeEqual(provided, wanted);
}

export async function GET(request: NextRequest) {
  if (!hasValidHealthToken(request)) {
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
  }

  const ip = getClientIP(request); // Use helper function

  // Rate limiting - 10 requests per minute
  const limit = await checkRateLimit(RATE_LIMITS.health, ip);

  if (!limit.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  try {
    const healthStatus = await getHealthStatus();

    logger.info("Health check requested", {
      ip,
      status: healthStatus.status,
      timestamp: healthStatus.timestamp,
    });

    const statusCode = healthStatus.status === "healthy" ? 200 : 503;

    return NextResponse.json(healthStatus, {
      status: statusCode,
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    });
  } catch (error) {
    logger.error("Health check failed", { error, ip });

    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        error: "Health check failed",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      }
    );
  }
}
