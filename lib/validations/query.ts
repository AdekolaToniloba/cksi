// lib/validations/query.ts

/**
 * Parses an integer query parameter, falling back to `fallback` when it is
 * missing or not a number, and clamping it to [min, max].
 */
export function boundedIntParam(
  raw: string | null,
  { fallback, min, max }: { fallback: number; min: number; max: number }
): number {
  const parsed = raw === null ? Number.NaN : Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/** Returns `value` if it is one of `allowed`, otherwise null. */
export function enumParam<T extends string>(
  value: string | null,
  allowed: readonly T[]
): T | null {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}
