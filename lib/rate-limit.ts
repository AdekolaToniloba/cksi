// lib/rate-limit.ts
//
// Shared rate limiting (SEC-05). Counters live in Upstash Redis so they hold
// across serverless instances and cold starts, and every policy has its own
// namespace so one route can never consume another route's quota.
//
// Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Without them
// the limiter falls back to a per-process counter, which is only suitable for
// local development and tests; production logs an error until they are set.
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { logger } from "@/lib/monitoring/logger";

export type RateLimitPolicy = {
  name: string;
  limit: number;
  windowSeconds: number;
};

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export const RATE_LIMITS = {
  contact: { name: "contact", limit: 3, windowSeconds: 60 },
  newsletter: { name: "newsletter", limit: 5, windowSeconds: 60 },
  volunteer: { name: "volunteer", limit: 5, windowSeconds: 60 },
  loginByIp: { name: "login-ip", limit: 20, windowSeconds: 15 * 60 },
  loginByAccount: { name: "login-account", limit: 10, windowSeconds: 15 * 60 },
  upload: { name: "upload", limit: 60, windowSeconds: 60 },
  export: { name: "export", limit: 10, windowSeconds: 60 },
  health: { name: "health", limit: 10, windowSeconds: 60 },
  metrics: { name: "metrics", limit: 20, windowSeconds: 60 },
  donationCheckout: { name: "donation-checkout", limit: 10, windowSeconds: 60 },
  donationStatus: { name: "donation-status", limit: 30, windowSeconds: 60 },
  transferNotification: { name: "transfer-notification", limit: 5, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitPolicy>;

const environment = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development";

function counterKey(policy: RateLimitPolicy, identifier: string) {
  return `cksi:${environment}:${policy.name}:${identifier}`;
}

// --- Upstash-backed limiter --------------------------------------------------

let redis: Redis | null | undefined;
const limiters = new Map<string, Ratelimit>();

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;

  if (!redis && process.env.NODE_ENV === "production") {
    logger.error(
      "UPSTASH_REDIS_REST_URL/TOKEN are not set; rate limits are per-instance only"
    );
  }

  return redis;
}

function getLimiter(client: Redis, policy: RateLimitPolicy): Ratelimit {
  let limiter = limiters.get(policy.name);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(policy.limit, `${policy.windowSeconds} s`),
      prefix: "cksi:ratelimit",
    });
    limiters.set(policy.name, limiter);
  }
  return limiter;
}

// --- Local fallback ----------------------------------------------------------

const localCounters = new Map<string, { count: number; windowStart: number }>();

function checkLocally(policy: RateLimitPolicy, key: string): RateLimitResult {
  const now = Date.now();
  const windowMs = policy.windowSeconds * 1000;
  const entry = localCounters.get(key);

  const current =
    entry && now - entry.windowStart < windowMs ? entry : { count: 0, windowStart: now };
  current.count += 1;
  localCounters.set(key, current);

  // Keep the map bounded in long-lived dev servers.
  if (localCounters.size > 10_000) {
    for (const [staleKey, value] of localCounters) {
      if (now - value.windowStart >= windowMs) localCounters.delete(staleKey);
    }
  }

  return {
    success: current.count <= policy.limit,
    remaining: Math.max(0, policy.limit - current.count),
    retryAfterSeconds: Math.max(1, Math.ceil((current.windowStart + windowMs - now) / 1000)),
  };
}

/** Test-only: clears the local fallback counters. */
export function resetLocalRateLimits() {
  localCounters.clear();
}

// --- Public API --------------------------------------------------------------

/**
 * Counts one request against `policy` for `identifier` (for example a client IP
 * or a normalized account email). If Upstash is unreachable the request is
 * allowed and the failure is logged, so an outage never takes the site down.
 */
export async function checkRateLimit(
  policy: RateLimitPolicy,
  identifier: string
): Promise<RateLimitResult> {
  const key = counterKey(policy, identifier);
  const client = getRedis();

  if (!client) {
    return checkLocally(policy, key);
  }

  try {
    const result = await getLimiter(client, policy).limit(key);
    return {
      success: result.success,
      remaining: result.remaining,
      retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  } catch (error) {
    logger.error("Rate limiter unavailable; allowing request", {
      policy: policy.name,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return { success: true, remaining: policy.limit, retryAfterSeconds: 0 };
  }
}

/** Standard headers for a rejected request. */
export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  return {
    "Retry-After": String(result.retryAfterSeconds),
    "X-RateLimit-Remaining": String(result.remaining),
  };
}
