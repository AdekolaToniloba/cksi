// app/api/webhooks/bachs/route.ts
//
// Signed Bachs webhook receiver (DON-08). Order of operations:
// 1. Verify X-Bachs-Signature-V2 against the raw body (reject 400 otherwise).
// 2. Validate the envelope and that it belongs to CKSI's Bachs account.
// 3. Record the event (unique per provider/environment/event id) so duplicate
//    deliveries are recognised; already-processed events return 200 at once.
// 4. Apply the outcome through the central reconciliation service.
// 5. Mark the event processed and return 200. Any failure before that returns
//    500 so Bachs retries (deliveries are at-least-once).
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";
import { BachsConfigError, getBachsConfig } from "@/lib/payments/bachs/config";
import { verifyBachsSignature } from "@/lib/payments/bachs/webhook";
import {
  outcomeFromWebhook,
  webhookEnvelopeSchema,
  webhookReference,
  type WebhookEnvelope,
} from "@/lib/payments/bachs/outcomes";
import { applyAttemptOutcome } from "@/lib/payments/reconcile";
import { runAfterResponse } from "@/lib/jobs/schedule";
import { sendPendingReceipts } from "@/lib/receipts/sender";

const MAX_BODY_BYTES = 256 * 1024;

/** Identifiers, status and amounts only; payer names and bank details are dropped. */
function summarize(event: WebhookEnvelope): Prisma.InputJsonObject {
  const pick = (key: string) => {
    const value = event.data[key];
    return typeof value === "string" || typeof value === "number" ? value : null;
  };
  return {
    charge_id: pick("charge_id"),
    checkout_id: pick("checkout_id"),
    reference: pick("reference"),
    status: pick("status"),
    amount: pick("amount"),
    amount_paid: pick("amount_paid"),
    currency: pick("currency"),
    settlement_amount: pick("settlement_amount"),
    settlement_currency: pick("settlement_currency"),
    processing_fee: pick("processing_fee"),
  };
}

export async function POST(request: NextRequest) {
  let config;
  try {
    config = getBachsConfig();
  } catch (error) {
    logger.error("Bachs webhook received but Bachs is not configured", {
      error: error instanceof BachsConfigError ? error.message : "Unknown error",
    });
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  if (!config.webhookSecret || !config.accountId) {
    logger.error("BACHS_WEBHOOK_SECRET and BACHS_ACCOUNT_ID are required to accept webhooks");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  const signature = verifyBachsSignature(
    rawBody,
    request.headers.get("x-bachs-signature-v2"),
    config.webhookSecret
  );
  if (!signature.valid) {
    logger.warn("Rejected Bachs webhook", { reason: signature.reason });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: WebhookEnvelope;
  try {
    const parsed = webhookEnvelopeSchema.safeParse(JSON.parse(rawBody));
    if (!parsed.success) throw new Error("invalid envelope");
    event = parsed.data;
  } catch {
    logger.error("Signed Bachs webhook has an invalid envelope");
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  // Connected-account events carry `account`; CKSI only accepts its own.
  const origin = event.organization_id ?? null;
  if (origin !== config.accountId) {
    logger.error("Bachs webhook for a different account", { eventId: event.id });
    return NextResponse.json({ error: "Unexpected account" }, { status: 400 });
  }

  const eventKey = {
    provider: "BACHS" as const,
    environment: config.environment,
    eventId: event.id,
  };

  try {
    let record = await prisma.webhookEvent.findUnique({
      where: { provider_environment_eventId: eventKey },
    });

    if (record?.processedAt) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    if (!record) {
      try {
        record = await prisma.webhookEvent.create({
          data: { ...eventKey, type: event.type, summary: summarize(event) },
        });
      } catch (error) {
        // A concurrent delivery of the same event created it first.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          return NextResponse.json({ received: true, duplicate: true });
        }
        throw error;
      }
    }

    const outcome = outcomeFromWebhook(event);
    const { reference, checkoutId } = webhookReference(event);
    const result = outcome
      ? await applyAttemptOutcome(
          { environment: config.environment, reference, checkoutId },
          outcome
        )
      : "ignored";

    if (result === "review") {
      logger.warn("Bachs payment held for review", { eventId: event.id, type: event.type });
    }

    await prisma.webhookEvent.update({
      where: { id: record.id },
      data: { processedAt: new Date(), outcome: result },
    });

    if (result === "confirmed") {
      runAfterResponse("send-receipts", () => sendPendingReceipts({ limit: 5 }));
    }

    return NextResponse.json({ received: true, outcome: result });
  } catch (error) {
    logger.error("Bachs webhook processing failed; Bachs will retry", {
      eventId: event.id,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
