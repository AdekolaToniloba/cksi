import { describe, expect, it } from "vitest";

import {
  outcomeFromCheckoutSession,
  outcomeFromWebhook,
  webhookEnvelopeSchema,
} from "@/lib/payments/bachs/outcomes";
import { bachsEvent } from "@/tests/helpers/bachs";

function envelope(fixture: Parameters<typeof bachsEvent>[0], data: Record<string, unknown> = {}) {
  return webhookEnvelopeSchema.parse(bachsEvent(fixture, { data }));
}

describe("outcomeFromWebhook (captured sandbox payloads)", () => {
  it("maps collection.succeeded with lowercase 'success' to a confirmed amount", () => {
    expect(outcomeFromWebhook(envelope("collection-succeeded"))).toMatchObject({
      kind: "succeeded",
      providerStatus: "success",
      received: { amountMinor: 500000n, currency: "NGN" },
      fee: { amountMinor: 5000n },
      settlement: { amountMinor: 495000n, currency: "NGN" },
    });
  });

  it("accepts the documented uppercase SUCCEEDED as well", () => {
    expect(outcomeFromWebhook(envelope("collection-succeeded", { status: "SUCCEEDED" }))?.kind).toBe("succeeded");
  });

  it.each(["OVERPAID", "ACCEPTED", "something_new"])("holds status %s for review", (status) => {
    expect(outcomeFromWebhook(envelope("collection-succeeded", { status }))?.kind).toBe("review");
  });

  it("holds a success without a readable amount for review", () => {
    expect(outcomeFromWebhook(envelope("collection-succeeded", { amount: "5,000" }))?.kind).toBe("review");
  });

  it("maps failures and expiries", () => {
    expect(outcomeFromWebhook(envelope("collection-failed"))?.kind).toBe("failed");
    expect(outcomeFromWebhook(envelope("collection-failed", { status: "EXPIRED" }))?.kind).toBe("expired");
    expect(outcomeFromWebhook(envelope("checkout-expired"))?.kind).toBe("expired");
  });

  it("holds underpayments for review with the amount actually paid", () => {
    const event = webhookEnvelopeSchema.parse({
      ...bachsEvent("collection-succeeded"),
      type: "collection.underpaid",
      data: { reference: "r", amount_paid: "4000.00", amount_expected: "5000.00", currency: "NGN", status: "UNDERPAID" },
    });
    expect(outcomeFromWebhook(event)).toMatchObject({
      kind: "review",
      received: { amountMinor: 400000n, currency: "NGN" },
    });
  });

  it("ignores events that do not change a payment", () => {
    const event = webhookEnvelopeSchema.parse({ ...bachsEvent("checkout-expired"), type: "customer.created" });
    expect(outcomeFromWebhook(event)).toBeNull();
  });
});

describe("outcomeFromCheckoutSession", () => {
  const base = { checkout_id: "chk_abc", status: "open", amount: "10000.00", currency: "NGN" };

  it("returns null while the donor has not paid", () => {
    expect(
      outcomeFromCheckoutSession({ ...base, charge: { status: "created", payment_id: "ch_1", amount_paid: "0.00" } })
    ).toBeNull();
  });

  it("confirms from the amount actually paid", () => {
    expect(
      outcomeFromCheckoutSession({
        ...base,
        status: "completed",
        charge: { status: "succeeded", payment_id: "ch_1", amount: "10000.00", amount_paid: "10000.00", currency: "NGN" },
      })
    ).toMatchObject({ kind: "succeeded", providerPaymentId: "ch_1", received: { amountMinor: 1000000n } });
  });

  it("reports expired sessions", () => {
    expect(outcomeFromCheckoutSession({ ...base, status: "expired", charge: null })?.kind).toBe("expired");
  });
});
