// lib/payments/bachs/outcomes.ts
//
// Translates what Bachs reports (webhook events, checkout sessions) into the
// provider-neutral outcomes applied by lib/payments/reconcile.ts. Status
// strings are compared case-insensitively: the sandbox sends "success" while
// the docs show "SUCCEEDED".
import "server-only";
import { z } from "zod";
import { parseMajorToMinor } from "@/lib/money";
import type { ProviderOutcome } from "@/lib/payments/reconcile";
import type { CheckoutSession } from "./client";

const SUCCESS_STATUSES = new Set(["success", "succeeded", "successful", "paid"]);

export const webhookEnvelopeSchema = z.object({
  id: z.string().regex(/^evt_[A-Za-z0-9]+$/),
  type: z.string().min(1).max(100),
  created_at: z.string().optional(),
  organization_id: z.string().optional(),
  data: z.record(z.string(), z.unknown()),
});

export type WebhookEnvelope = z.infer<typeof webhookEnvelopeSchema>;

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= 200 ? value : null;
}

function money(amount: unknown, currency: unknown) {
  const amountText = str(amount);
  const currencyText = str(currency);
  if (!amountText || !currencyText) return null;
  const amountMinor = parseMajorToMinor(amountText);
  return amountMinor === null ? null : { amountMinor, currency: currencyText.toUpperCase() };
}

export type WebhookReference = { reference: string | null; checkoutId: string | null };

export function webhookReference(event: WebhookEnvelope): WebhookReference {
  return { reference: str(event.data.reference), checkoutId: str(event.data.checkout_id) };
}

/** Returns null for events that do not change a payment's outcome. */
export function outcomeFromWebhook(event: WebhookEnvelope): ProviderOutcome | null {
  const data = event.data;
  const status = (str(data.status) ?? "").toLowerCase();
  const paymentId = str(data.charge_id);

  switch (event.type) {
    case "collection.succeeded": {
      const received = money(data.amount, data.currency);
      if (!received) {
        return { kind: "review", providerStatus: status, providerPaymentId: paymentId, reason: "Success event without a readable amount" };
      }
      if (SUCCESS_STATUSES.has(status)) {
        return {
          kind: "succeeded",
          providerStatus: status,
          providerPaymentId: paymentId,
          received,
          fee: money(data.processing_fee, data.processing_fee_currency),
          settlement: money(data.settlement_amount, data.settlement_currency),
        };
      }
      // OVERPAID, ACCEPTED (paid on other terms) or anything new: a person decides.
      const overpaid = money(data.received_amount, data.currency);
      return {
        kind: "review",
        providerStatus: status,
        providerPaymentId: paymentId,
        received: overpaid ?? received,
        reason: `Payment reported with status "${status || "unknown"}"`,
      };
    }

    case "collection.failed":
      return status === "expired"
        ? { kind: "expired", providerStatus: status }
        : { kind: "failed", providerStatus: status || "failed", providerPaymentId: paymentId, reason: str(data.reason) };

    case "collection.underpaid":
      return {
        kind: "review",
        providerStatus: status || "underpaid",
        providerPaymentId: paymentId,
        received: money(data.amount_paid, data.currency),
        reason: "Donor paid less than the amount due",
      };

    case "checkout.expired":
      return { kind: "expired", providerStatus: status || "expired" };

    default:
      return null;
  }
}

/** Outcome from a polled checkout session; null while still in progress. */
export function outcomeFromCheckoutSession(session: CheckoutSession): ProviderOutcome | null {
  const charge = session.charge ?? null;
  const chargeStatus = (charge?.status ?? "").toLowerCase();
  const paymentId = charge?.payment_id ?? null;

  if (SUCCESS_STATUSES.has(chargeStatus)) {
    const received = money(charge?.amount_paid ?? charge?.amount, charge?.currency ?? session.currency);
    if (!received) {
      return { kind: "review", providerStatus: chargeStatus, providerPaymentId: paymentId, reason: "Paid session without a readable amount" };
    }
    return { kind: "succeeded", providerStatus: chargeStatus, providerPaymentId: paymentId, received };
  }

  if (chargeStatus === "failed") {
    return { kind: "failed", providerStatus: chargeStatus, providerPaymentId: paymentId };
  }

  if (session.status.toLowerCase() === "expired") {
    return { kind: "expired", providerStatus: "expired" };
  }

  return null;
}
