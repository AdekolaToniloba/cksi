// lib/jobs/schedule.ts
//
// Shared helpers for background work.
import "server-only";
import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { logger } from "@/lib/monitoring/logger";

/** True when the request carries "Authorization: Bearer $CRON_SECRET" (what Vercel Cron sends). */
export function hasCronSecret(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (!secret || secret.length < 16 || !header?.startsWith("Bearer ")) return false;

  const provided = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * Runs `task` after the response is sent (Next.js `after`). Failures are only
 * logged: the scheduled job is the backstop. Outside a request (tests,
 * scripts) the task is skipped.
 */
export function runAfterResponse(name: string, task: () => Promise<unknown>) {
  try {
    after(async () => {
      try {
        await task();
      } catch (error) {
        logger.warn(`Background task "${name}" failed`, {
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });
  } catch {
    // No request scope; the scheduled job will pick the work up.
  }
}
