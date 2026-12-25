// lib/payments/recovery.ts
//
// Bounded recovery for card payments (DON-09). Safe to run repeatedly:
// 1. CREATED attempts older than a couple of minutes: Bachs may or may not have
//    created the checkout. Replay the identical request with the same
//    idempotency key (valid for 24 hours) and store what Bachs returns.
// 2. CHECKOUT_OPEN attempts not updated recently: ask Bachs for the checkout
//    and apply any final outcome through the central reconciliation service,
//    covering webhooks that never arrived.
import "server-only";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";
import { getBachsConfig, getSiteOrigin } from "./bachs/config";
import { BachsApiError, createCheckoutSession, getCheckoutSession } from "./bachs/client";
import { outcomeFromCheckoutSession } from "./bachs/outcomes";
import { applyAttemptOutcome } from "./reconcile";
import { buildCheckoutRequest, saveCreatedCheckout } from "./checkout";

const BATCH_SIZE = 25;
const MINUTE = 60_000;

export type RecoverySummary = {
  recreated: number;
  creationFailed: number;
  refreshed: number;
  outcomes: Record<string, number>;
  errors: number;
};

export async function recoverPayments(now: Date = new Date()): Promise<RecoverySummary> {
  const config = getBachsConfig();
  const siteOrigin = getSiteOrigin();
  const summary: RecoverySummary = { recreated: 0, creationFailed: 0, refreshed: 0, outcomes: {}, errors: 0 };

  const unknownCreations = await prisma.paymentAttempt.findMany({
    where: {
      provider: "BACHS",
      environment: config.environment,
      status: "CREATED",
      createdAt: {
        lt: new Date(now.getTime() - 2 * MINUTE),
        // Beyond Bachs' 24-hour idempotency window a replay could create a new checkout.
        gt: new Date(now.getTime() - 23 * 60 * MINUTE),
      },
    },
    include: { donation: true },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
  });

  for (const attempt of unknownCreations) {
    try {
      const checkout = await createCheckoutSession(
        config,
        buildCheckoutRequest(attempt, attempt.donation, siteOrigin)
      );
      await saveCreatedCheckout(attempt.id, checkout);
      summary.recreated += 1;
    } catch (error) {
      if (error instanceof BachsApiError && !error.isRetryable) {
        await prisma.paymentAttempt.updateMany({
          where: { id: attempt.id, status: "CREATED" },
          data: { status: "CREATION_FAILED", lastProviderStatus: error.errorCode ?? String(error.status) },
        });
        summary.creationFailed += 1;
      } else {
        summary.errors += 1;
      }
      logger.warn("Recovery could not settle checkout creation", {
        reference: attempt.reference,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  const openCheckouts = await prisma.paymentAttempt.findMany({
    where: {
      provider: "BACHS",
      environment: config.environment,
      status: "CHECKOUT_OPEN",
      providerCheckoutId: { not: null },
      updatedAt: { lt: new Date(now.getTime() - 10 * MINUTE) },
    },
    orderBy: { updatedAt: "asc" },
    take: BATCH_SIZE,
  });

  for (const attempt of openCheckouts) {
    try {
      const session = await getCheckoutSession(config, attempt.providerCheckoutId!);
      summary.refreshed += 1;
      const outcome = outcomeFromCheckoutSession(session);
      if (!outcome) {
        // Still open: touch it so the next run looks at older attempts first.
        await prisma.paymentAttempt.update({
          where: { id: attempt.id },
          data: { lastProviderStatus: session.payment_status ?? session.status },
        });
        continue;
      }
      const result = await applyAttemptOutcome(
        { environment: attempt.environment, reference: attempt.reference, checkoutId: attempt.providerCheckoutId },
        outcome
      );
      summary.outcomes[result] = (summary.outcomes[result] ?? 0) + 1;
    } catch (error) {
      summary.errors += 1;
      logger.warn("Recovery could not refresh checkout", {
        reference: attempt.reference,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return summary;
}
