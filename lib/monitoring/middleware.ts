// lib/monitoring/middleware.ts - Fixed version
import { NextRequest, NextResponse } from "next/server";
import { logger } from "./logger";
import { metrics } from "./metrics";
import { getClientIP } from "@/lib/utils/ip";

export function createLoggingMiddleware() {
  return async (request: NextRequest) => {
    const start = Date.now();
    const { method, url } = request;
    const ip = getClientIP(request); // Use helper function
    const userAgent = request.headers.get("user-agent") || "Unknown";

    // Log request
    logger.info("Request received", {
      method,
      url,
      ip,
      userAgent,
    });

    // Continue to the next middleware/handler
    const response = NextResponse.next();

    // Log response
    const duration = Date.now() - start;
    const status = response.status;

    logger.info("Request completed", {
      method,
      url,
      status,
      duration,
    });

    // Collect metrics
    metrics.collect("response_time", duration, "ms", {
      method,
      status: status.toString(),
    });

    return response;
  };
}

// Rate limiting moved to lib/rate-limit.ts (shared, per-route counters).
