// lib/payments/bachs/webhook.ts
//
// Verifies X-Bachs-Signature-V2: "t=<unix seconds>,v1=<hex>[,v1=<hex>...]",
// where each v1 is HMAC-SHA256(secret, "<t>.<raw body>"). Several v1 values are
// sent during a secret rotation; any match is accepted. The legacy
// X-Bachs-Signature header is not sent on every delivery, so it is not used.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const WEBHOOK_TOLERANCE_SECONDS = 300;
const HEX_SHA256 = /^[0-9a-f]{64}$/i;

export type SignatureCheck =
  | { valid: true; timestamp: number }
  | { valid: false; reason: "missing" | "malformed" | "stale" | "mismatch" };

export function verifyBachsSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
  toleranceSeconds: number = WEBHOOK_TOLERANCE_SECONDS
): SignatureCheck {
  if (!header) return { valid: false, reason: "missing" };

  let timestamp: number | null = null;
  const signatures: Buffer[] = [];

  for (const part of header.split(",")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (key === "t" && /^\d{1,12}$/.test(value)) timestamp = Number(value);
    if (key === "v1" && HEX_SHA256.test(value)) signatures.push(Buffer.from(value, "hex"));
  }

  if (timestamp === null || !Number.isSafeInteger(timestamp) || signatures.length === 0) {
    return { valid: false, reason: "malformed" };
  }

  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return { valid: false, reason: "stale" };
  }

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`, "utf8").digest();
  const matches = signatures.some(
    (signature) => signature.length === expected.length && timingSafeEqual(signature, expected)
  );

  return matches ? { valid: true, timestamp } : { valid: false, reason: "mismatch" };
}
