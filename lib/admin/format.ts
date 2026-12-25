// lib/admin/format.ts
//
// Small presentation helpers shared by admin screens.

/** "jane.doe@example.com" -> "j•••@example.com". Keeps the domain for recognition. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const at = email.lastIndexOf("@");
  if (at <= 0) return "•••";
  return `${email[0]}•••${email.slice(at)}`;
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

/** "+3 (+25%)", "−2 (−50%)", or "+4" when there was nothing to compare with. */
export function formatChange(change: { absolute: number; percent: number | null }): string {
  const sign = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "±");
  const absolute = `${sign(change.absolute)}${formatCount(Math.abs(change.absolute))}`;
  return change.percent === null ? absolute : `${absolute} (${sign(change.percent)}${Math.abs(change.percent)}%)`;
}

export function humanize(value: string): string {
  const words = value.toLowerCase().split("_").join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const METHOD_LABELS: Record<string, string> = {
  NGN_CARD: "NGN card",
  USD_CARD: "USD card",
  BANK_TRANSFER: "Bank transfer",
  PAYSTACK: "Paystack (legacy)",
  BACHS: "Bachs",
};

export function paymentMethodLabel(method: string | null, provider: string): string {
  return METHOD_LABELS[method ?? provider] ?? humanize(method ?? provider);
}
