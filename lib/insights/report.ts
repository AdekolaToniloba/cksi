// lib/insights/report.ts
//
// Shared plumbing for the read-only Google reports in Traffic & SEO:
// result states, a bounded aggregate cache, timeouts and sanitised errors.
// Only aggregate figures are cached, keyed by property and date window.
import "server-only";

export const REPORT_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
export const REPORT_TIMEOUT_MS = 10_000;
const MAX_CACHE_ENTRIES = 64;

export type ReportResult<T> =
  /** Settings are missing; the page shows how to connect the source. */
  | { status: "not_configured"; missing: string[] }
  /** A fresh read, or one cached for less than six hours. */
  | { status: "ready"; data: T; fetchedAt: string }
  /** The refresh failed; the last good read is shown and labelled stale. */
  | { status: "stale"; data: T; fetchedAt: string; code: string }
  /** The source failed and nothing earlier is cached. */
  | { status: "unavailable"; code: string };

type Entry = { value: unknown; fetchedAt: number };
const store = new Map<string, Entry>();

export function clearReportCache(): void {
  store.clear();
}

export class ReportTimeoutError extends Error {
  constructor() {
    super("Report request timed out");
    this.name = "ReportTimeoutError";
  }
}

export async function withTimeout<T>(promise: Promise<T>, ms: number = REPORT_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new ReportTimeoutError()), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** A short code for the admin screen. Never the provider's message, which can echo request details. */
export function reportErrorCode(error: unknown): string {
  if (error instanceof ReportTimeoutError) return "TIMEOUT";
  const candidate = error as { code?: unknown; status?: unknown; response?: { status?: unknown } } | null;
  const status = [candidate?.response?.status, candidate?.status, candidate?.code].find((value) => typeof value === "number");
  if (status === 401 || status === 403) return "ACCESS_DENIED";
  if (status === 404) return "NOT_FOUND";
  if (status === 429) return "QUOTA_EXCEEDED";
  if (typeof status === "number" && status >= 500) return "PROVIDER_UNAVAILABLE";
  if (typeof status === "number" && status >= 400) return "REQUEST_REJECTED";
  const code = candidate?.code;
  if (typeof code === "string" && /^(ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN)$/.test(code)) return "NETWORK";
  if (error instanceof Error && /private key|PEM|DECODER|asn1/i.test(error.message)) return "CREDENTIALS_INVALID";
  return "PROVIDER_ERROR";
}

/**
 * Serves a cached aggregate for up to six hours, otherwise loads it. When a
 * refresh fails, the last good value is returned and marked stale; with no
 * earlier value the source is reported unavailable. Failures are not cached.
 */
export async function cachedReport<T>(
  key: string,
  load: () => Promise<T>,
  now: () => number = Date.now,
): Promise<Exclude<ReportResult<T>, { status: "not_configured" }>> {
  const cached = store.get(key);
  if (cached && now() - cached.fetchedAt < REPORT_CACHE_TTL_MS) {
    return { status: "ready", data: cached.value as T, fetchedAt: new Date(cached.fetchedAt).toISOString() };
  }
  try {
    const value = await withTimeout(load());
    const fetchedAt = now();
    store.delete(key);
    store.set(key, { value, fetchedAt });
    while (store.size > MAX_CACHE_ENTRIES) store.delete(store.keys().next().value as string);
    return { status: "ready", data: value, fetchedAt: new Date(fetchedAt).toISOString() };
  } catch (error) {
    const code = reportErrorCode(error);
    console.error(`[insights] report refresh failed (${code})`);
    if (cached) return { status: "stale", data: cached.value as T, fetchedAt: new Date(cached.fetchedAt).toISOString(), code };
    return { status: "unavailable", code };
  }
}

export function missingSettings(names: string[]): string[] {
  return names.filter((name) => !process.env[name]?.trim());
}

/** Service-account key from an env var that may store newlines as "\n". */
export function reportingKey(): string | undefined {
  return process.env.GA_PRIVATE_KEY?.replace(/\\n/g, "\n");
}
