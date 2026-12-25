// app/api/webhooks/paystack/route.ts
//
// Legacy webhook (SEC-06). New Paystack checkouts are disabled; this route stays
// only so donations that were already pending can still settle. Remove it once
// the pending legacy attempts are reconciled (DON-11).
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";

type ChargeOutcome = "COMPLETED" | "FAILED";

type PaystackCharge = {
  reference: string;
  amount?: number; // minor units (kobo / cents)
  currency?: string;
};

const SHA512_HEX = /^[0-9a-f]{128}$/i;

function hasValidSignature(
  body: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature || !SHA512_HEX.test(signature)) return false;

  const expected = createHmac("sha512", secret).update(body).digest();
  const provided = Buffer.from(signature, "hex");
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function parseCharge(data: unknown): PaystackCharge | null {
  if (typeof data !== "object" || data === null) return null;
  const { reference, amount, currency } = data as Record<string, unknown>;

  if (typeof reference !== "string" || reference.length === 0 || reference.length > 128) {
    return null;
  }

  return {
    reference,
    amount: Number.isSafeInteger(amount) ? (amount as number) : undefined,
    currency: typeof currency === "string" ? currency.toUpperCase() : undefined,
  };
}

/**
 * Applies a legacy outcome exactly once.
 * - Success must match the stored amount and currency, or it is held for review.
 * - Success may repair a FAILED record (the retired verifier marked timeouts as
 *   failed); failure only ever moves a PENDING record, so a late failure event
 *   can never downgrade a completed donation.
 * Database errors propagate so Paystack retries the delivery.
 */
async function settleCharge(charge: PaystackCharge, outcome: ChargeOutcome) {
  const donation = await prisma.donation.findUnique({
    where: { paymentReference: charge.reference },
  });

  if (!donation) {
    logger.warn("Legacy Paystack event for unknown reference", {
      reference: charge.reference,
    });
    return;
  }

  if (outcome === "COMPLETED") {
    const expectedMinor = Math.round(donation.amount * 100);
    const matches =
      charge.amount === expectedMinor &&
      charge.currency === donation.currency.toUpperCase();

    if (!matches) {
      logger.error("Legacy Paystack payment does not match donation; held for review", {
        donationId: donation.id,
        reference: charge.reference,
        expectedAmountMinor: expectedMinor,
        receivedAmountMinor: charge.amount ?? null,
        expectedCurrency: donation.currency,
        receivedCurrency: charge.currency ?? null,
      });
      return;
    }
  }

  const fromStatuses: Array<"PENDING" | "FAILED"> =
    outcome === "COMPLETED" ? ["PENDING", "FAILED"] : ["PENDING"];

  const result = await prisma.donation.updateMany({
    where: { id: donation.id, status: { in: fromStatuses } },
    data: { status: outcome, paystackReference: charge.reference },
  });

  if (result.count === 0) {
    logger.info("Legacy Paystack event ignored; donation already settled", {
      donationId: donation.id,
      outcome,
    });
    return;
  }

  logger.info("Legacy Paystack donation settled", { donationId: donation.id, outcome });
}

export async function POST(request: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    logger.error("Paystack webhook received but PAYSTACK_SECRET_KEY is not configured");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  const body = await request.text();
  if (!hasValidSignature(body, request.headers.get("x-paystack-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: { event?: unknown; data?: unknown };
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    if (event.event === "charge.success" || event.event === "charge.failed") {
      const charge = parseCharge(event.data);

      if (!charge) {
        // Signed but malformed: retrying cannot fix it, so acknowledge and record it.
        logger.error("Legacy Paystack event has an invalid payload", { event: event.event });
      } else {
        await settleCharge(charge, event.event === "charge.success" ? "COMPLETED" : "FAILED");
      }
    } else {
      // Subscriptions were never created through this integration; acknowledge only.
      logger.info("Legacy Paystack event acknowledged without processing", {
        event: typeof event.event === "string" ? event.event : "unknown",
      });
    }

    return NextResponse.json({ status: "success" });
  } catch (error) {
    logger.error("Legacy Paystack webhook processing failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
