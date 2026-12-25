// lib/admin/settle.ts
import "server-only";
import { logger } from "@/lib/monitoring/logger";

export type Settled<T> = { ok: true; value: T } | { ok: false };

/** Runs a panel's query. Failures are logged by error type only and reported as unavailable, never as zero. */
export async function settle<T>(panel: string, task: () => Promise<T>): Promise<Settled<T>> {
  try {
    return { ok: true, value: await task() };
  } catch (error) {
    logger.warn("Admin panel query failed", { panel, error: error instanceof Error ? error.name : "Unknown error" });
    return { ok: false };
  }
}
