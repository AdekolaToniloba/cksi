/* Shared formatting for DB-driven content. */
const LONG_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });

export const NBSP = String.fromCharCode(160);

export function formatLongDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : LONG_DATE.format(date);
}

export function pluralize(count: number, noun: string): string {
  return count + " " + noun + (count === 1 ? "" : "s");
}
