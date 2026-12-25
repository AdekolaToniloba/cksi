// lib/admin/time.ts
//
// Reporting periods for CKSI's own records. Instants are stored in UTC; days are
// counted on Africa/Lagos calendar dates. Lagos uses West Africa Time (UTC+01:00)
// all year with no daylight saving, so a Lagos midnight is a fixed UTC instant.

export const CKSI_TIME_ZONE = "Africa/Lagos";
const LAGOS_OFFSET = "+01:00";
const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const TREND_PERIODS = [7, 28, 90] as const;
export type TrendPeriod = (typeof TREND_PERIODS)[number];
export const DEFAULT_TREND_PERIOD: TrendPeriod = 28;

/** A half-open interval [start, end) of instants. */
export type InstantRange = { start: Date; end: Date };

export type ReportingWindow = {
  days: TrendPeriod;
  current: InstantRange;
  previous: InstantRange;
  /** Inclusive Lagos calendar dates for labels, e.g. 2026-11-27 to 2026-12-24. */
  firstDay: string;
  lastDay: string;
};

/** The Lagos calendar date (YYYY-MM-DD) that contains `instant`. */
export function lagosDate(instant: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CKSI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** True for a real calendar date in YYYY-MM-DD form between 2000 and 2100. */
export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  if (year < 2000 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** The instant at which the given Lagos calendar date begins. */
export function lagosMidnight(isoDate: string): Date {
  if (!isIsoDate(isoDate)) throw new RangeError(`Not a calendar date: ${isoDate}`);
  return new Date(`${isoDate}T00:00:00${LAGOS_OFFSET}`);
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Inclusive Lagos dates → half-open instant range. Either side may be open. */
export function lagosDateRange(from?: string, to?: string): Partial<InstantRange> {
  return {
    ...(from ? { start: lagosMidnight(from) } : {}),
    ...(to ? { end: lagosMidnight(addDays(to, 1)) } : {}),
  };
}

export function parseTrendPeriod(value: string | null | undefined): TrendPeriod {
  const number = Number(value);
  return (TREND_PERIODS as readonly number[]).includes(number) ? (number as TrendPeriod) : DEFAULT_TREND_PERIOD;
}

/**
 * The last `days` complete Lagos days (today is excluded because it is not
 * over yet) and the equal period immediately before them.
 */
export function reportingWindow(days: TrendPeriod, now: Date = new Date()): ReportingWindow {
  const today = lagosDate(now);
  const firstDay = addDays(today, -days);
  const lastDay = addDays(today, -1);
  const current = { start: lagosMidnight(firstDay), end: lagosMidnight(today) };
  const previous = { start: lagosMidnight(addDays(firstDay, -days)), end: current.start };
  return { days, current, previous, firstDay, lastDay };
}

/** Readable Lagos timestamp for admin tables, e.g. "24 Dec 2026, 14:05". */
export function formatLagosDateTime(instant: Date | null | undefined): string {
  if (!instant) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CKSI_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(instant);
}

export function formatLagosDay(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(`${isoDate}T00:00:00Z`)
  );
}
