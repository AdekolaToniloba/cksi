// lib/money.ts
//
// Exact money handling. Amounts are stored as integer minor units (kobo for
// NGN, cents for USD) in BigInt, and exchanged with Bachs as decimal strings
// in major units ("10000.00"). Never use floating point for money.

export const SUPPORTED_CURRENCIES = ["NGN", "USD"] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

type CurrencyRules = {
  symbol: string;
  /** Smallest donation accepted, in minor units. */
  minMinor: bigint;
  /** Largest single online donation accepted, in minor units. */
  maxMinor: bigint;
};

export const CURRENCY_RULES: Record<SupportedCurrency, CurrencyRules> = {
  // Bachs' documented checkout minimums are ₦100 and $1.
  NGN: { symbol: "₦", minMinor: 100_00n, maxMinor: 50_000_000_00n },
  USD: { symbol: "$", minMinor: 1_00n, maxMinor: 50_000_00n },
};

const DECIMAL_AMOUNT = /^(\d{1,12})(?:\.(\d{1,2}))?$/;

export function isSupportedCurrency(value: unknown): value is SupportedCurrency {
  return typeof value === "string" && (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

/**
 * Parses a major-unit decimal string such as "10000", "10000.5" or "10000.50"
 * into minor units. Returns null for anything else (signs, exponents, commas,
 * more than two decimals, empty strings).
 */
export function parseMajorToMinor(value: string): bigint | null {
  const match = DECIMAL_AMOUNT.exec(value.trim());
  if (!match) return null;

  const [, whole, fraction = ""] = match;
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

/** Formats minor units as a two-decimal major-unit string: 1000000n -> "10000.00". */
export function minorToMajorString(minor: bigint): string {
  const negative = minor < 0n;
  const absolute = negative ? -minor : minor;
  const whole = absolute / 100n;
  const fraction = (absolute % 100n).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

/** Human-readable amount, e.g. "₦10,000.00". */
export function formatMinor(minor: bigint, currency: string): string {
  const rules = isSupportedCurrency(currency) ? CURRENCY_RULES[currency] : null;
  const [whole, fraction] = minorToMajorString(minor).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${rules?.symbol ?? `${currency} `}${grouped}.${fraction}`;
}

/** Legacy dual-write during BASE-05: the Float column still needs a value. */
export function minorToLegacyFloat(minor: bigint): number {
  return Number(minorToMajorString(minor));
}
