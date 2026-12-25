// lib/payments/bachs/client.ts
//
// Minimal, typed Bachs API client for hosted checkout. Response shapes follow
// the sandbox contracts captured in tests/fixtures/bachs (the docs disagree
// with the API in places), parsed leniently: unknown fields are ignored.
import "server-only";
import { z } from "zod";
import type { BachsConfig } from "./config";

const REQUEST_TIMEOUT_MS = 15_000;
const CHECKOUT_ID = /^chk_[A-Za-z0-9]+$/;
const DECIMAL = z.string().regex(/^\d+(\.\d+)?$/);

export class BachsApiError extends Error {
  constructor(
    readonly status: number,
    readonly errorCode: string | null,
    readonly detail: string,
    readonly details: unknown = null
  ) {
    super(`Bachs API ${status}${errorCode ? ` ${errorCode}` : ""}: ${detail}`);
    this.name = "BachsApiError";
  }

  /** 5xx, 429 and network failures leave the outcome unknown; retry with the same key. */
  get isRetryable() {
    return this.status >= 500 || this.status === 429 || this.status === 0;
  }
}

export type CheckoutSessionRequest = {
  reference: string;
  idempotencyKey: string;
  currency: "NGN" | "USD";
  /** Major-unit decimal string, e.g. "10000.00". */
  amount: string;
  paymentMethodTypes: Array<"NGN_CARD" | "USD_CARD">;
  customer: { email: string; name: string; phone_number?: string };
  metadata: Record<string, string>;
  successUrl: string;
  cancelUrl: string;
  expiresInMinutes: number;
};

const createdCheckoutSchema = z.object({
  checkout_id: z.string().regex(CHECKOUT_ID),
  checkout_url: z.string().url(),
  status: z.string(),
  amount: DECIMAL,
  currency: z.string(),
  reference: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
});

const chargeSchema = z
  .object({
    payment_id: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    amount: DECIMAL.nullable().optional(),
    amount_paid: DECIMAL.nullable().optional(),
    currency: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const checkoutSessionSchema = z.object({
  checkout_id: z.string().regex(CHECKOUT_ID),
  status: z.string(),
  amount: DECIMAL,
  currency: z.string(),
  reference: z.string().nullable().optional(),
  payment_status: z.string().nullable().optional(),
  charge: chargeSchema,
});

export type CreatedCheckout = z.infer<typeof createdCheckoutSchema>;
export type CheckoutSession = z.infer<typeof checkoutSessionSchema>;

async function request(
  config: BachsConfig,
  path: string,
  init: { method: "GET" | "POST"; body?: unknown; idempotencyKey?: string }
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        Accept: "application/json",
        ...(init.body !== undefined && { "Content-Type": "application/json" }),
        ...(init.idempotencyKey && { "Idempotency-Key": init.idempotencyKey }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.name : "network error";
    throw new BachsApiError(0, null, `Request failed (${reason})`);
  }

  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const body = (payload ?? {}) as { detail?: unknown; error_code?: unknown; details?: unknown };
    throw new BachsApiError(
      response.status,
      typeof body.error_code === "string" ? body.error_code : null,
      typeof body.detail === "string" ? body.detail : `HTTP ${response.status}`,
      body.details ?? null
    );
  }

  return payload;
}

export async function createCheckoutSession(
  config: BachsConfig,
  input: CheckoutSessionRequest
): Promise<CreatedCheckout> {
  const payload = await request(config, "/v1/checkout-sessions", {
    method: "POST",
    idempotencyKey: input.idempotencyKey,
    body: {
      pricing: { currency: input.currency, amount: input.amount },
      billing_currency: input.currency,
      payment_method_types: input.paymentMethodTypes,
      reference: input.reference,
      customer: input.customer,
      metadata: input.metadata,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      expires_in_minutes: input.expiresInMinutes,
    },
  });

  const parsed = createdCheckoutSchema.safeParse(payload);
  if (!parsed.success) {
    throw new BachsApiError(502, "MALFORMED_RESPONSE", "Unexpected checkout session response");
  }

  // Only ever redirect donors to this environment's Bachs checkout origin.
  if (new URL(parsed.data.checkout_url).origin !== config.checkoutOrigin) {
    throw new BachsApiError(502, "UNEXPECTED_CHECKOUT_ORIGIN", "Checkout URL is not on the Bachs checkout origin");
  }

  return parsed.data;
}

export async function getCheckoutSession(
  config: BachsConfig,
  checkoutId: string
): Promise<CheckoutSession> {
  // IDs come from our own records, but are still validated and encoded as one
  // path segment so no value can steer the request to another endpoint.
  if (!CHECKOUT_ID.test(checkoutId)) {
    throw new BachsApiError(400, "INVALID_CHECKOUT_ID", "Invalid checkout id");
  }

  const payload = await request(config, `/v1/checkout-sessions/${encodeURIComponent(checkoutId)}`, {
    method: "GET",
  });

  const parsed = checkoutSessionSchema.safeParse(payload);
  if (!parsed.success) {
    throw new BachsApiError(502, "MALFORMED_RESPONSE", "Unexpected checkout session response");
  }
  return parsed.data;
}
