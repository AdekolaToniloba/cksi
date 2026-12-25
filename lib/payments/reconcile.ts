// lib/payments/reconcile.ts
//
// The ONLY place a provider payment can confirm a donation (DON-02/DON-09).
// Webhooks, the recovery job and status refreshes all translate what Bachs
// reports into a ProviderOutcome and call applyAttemptOutcome().
//
// Invariants:
// - An attempt row is locked (SELECT ... FOR UPDATE) while its state changes,
//   so concurrent deliveries for the same payment are serialized.
// - SUCCEEDED is terminal: a late failure or expiry never downgrades it.
// - A success is confirmed only if amount and currency match what CKSI asked
//   for; anything else is held as REVIEW_REQUIRED for a person to resolve.
// - A provider payment id can confirm at most one attempt, and a donation is
//   confirmed at most once; a second payment is held for review.
import "server-only";
import { Prisma, type PaymentAttempt, type PaymentEnvironment } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { minorToLegacyFloat } from "@/lib/money";

type Money = { amountMinor: bigint; currency: string };

export type ProviderOutcome =
  | {
      kind: "succeeded";
      providerStatus: string;
      providerPaymentId: string | null;
      received: Money;
      fee?: Money | null;
      settlement?: Money | null;
    }
  | { kind: "failed"; providerStatus: string; providerPaymentId: string | null; reason?: string | null }
  | { kind: "expired"; providerStatus: string }
  | {
      kind: "review";
      providerStatus: string;
      providerPaymentId: string | null;
      received?: Money | null;
      reason: string;
    };

export type ReconcileResult =
  | "confirmed"
  | "already_confirmed"
  | "failed"
  | "expired"
  | "review"
  | "ignored"
  | "unknown_attempt";

export type AttemptLookup = {
  environment: PaymentEnvironment;
  reference?: string | null;
  checkoutId?: string | null;
};

type Tx = Prisma.TransactionClient;

async function findAndLockAttempt(tx: Tx, lookup: AttemptLookup): Promise<PaymentAttempt | null> {
  const conditions: Prisma.PaymentAttemptWhereInput[] = [];
  if (lookup.reference) conditions.push({ reference: lookup.reference });
  if (lookup.checkoutId) conditions.push({ providerCheckoutId: lookup.checkoutId });
  if (conditions.length === 0) return null;

  const candidate = await tx.paymentAttempt.findFirst({
    where: { provider: "BACHS", environment: lookup.environment, OR: conditions },
    select: { id: true },
  });
  if (!candidate) return null;

  await tx.$queryRaw`SELECT id FROM "PaymentAttempt" WHERE id = ${candidate.id} FOR UPDATE`;
  return tx.paymentAttempt.findUnique({ where: { id: candidate.id } });
}

async function holdForReview(
  tx: Tx,
  attempt: PaymentAttempt,
  outcome: ProviderOutcome,
  reason: string
): Promise<ReconcileResult> {
  const received = "received" in outcome ? outcome.received : null;

  await tx.paymentAttempt.update({
    where: { id: attempt.id },
    data: {
      // A confirmed payment stays confirmed; the note flags it for a person.
      status: attempt.status === "SUCCEEDED" ? "SUCCEEDED" : "REVIEW_REQUIRED",
      reviewReason: reason,
      lastProviderStatus: outcome.providerStatus,
      ...(received && {
        receivedAmountMinor: received.amountMinor,
        receivedCurrency: received.currency,
      }),
    },
  });
  return "review";
}

async function confirm(
  tx: Tx,
  attempt: PaymentAttempt,
  outcome: Extract<ProviderOutcome, { kind: "succeeded" }>
): Promise<ReconcileResult> {
  if (attempt.status === "SUCCEEDED") {
    if (!outcome.providerPaymentId || attempt.providerPaymentId === outcome.providerPaymentId) {
      return "already_confirmed";
    }
    return holdForReview(tx, attempt, outcome, "A second payment was reported for an already confirmed attempt");
  }

  if (attempt.status === "REVIEW_REQUIRED") return "review";

  const { received } = outcome;
  if (received.currency.toUpperCase() !== attempt.currency) {
    return holdForReview(tx, attempt, outcome, `Currency mismatch: expected ${attempt.currency}, received ${received.currency}`);
  }
  if (received.amountMinor !== attempt.expectedAmountMinor) {
    return holdForReview(
      tx,
      attempt,
      outcome,
      `Amount mismatch: expected ${attempt.expectedAmountMinor} minor units, received ${received.amountMinor}`
    );
  }

  if (outcome.providerPaymentId) {
    const reused = await tx.paymentAttempt.findFirst({
      where: {
        provider: attempt.provider,
        environment: attempt.environment,
        providerPaymentId: outcome.providerPaymentId,
        NOT: { id: attempt.id },
      },
      select: { id: true },
    });
    if (reused) {
      return holdForReview(tx, attempt, outcome, "Provider payment id is already linked to another attempt");
    }
  }

  const donation = await tx.donation.findUniqueOrThrow({ where: { id: attempt.donationId } });
  if (donation.status === "COMPLETED") {
    return holdForReview(tx, attempt, outcome, "Donation was already paid by another attempt");
  }

  const confirmedAt = new Date();
  await tx.paymentAttempt.update({
    where: { id: attempt.id },
    data: {
      status: "SUCCEEDED",
      providerPaymentId: outcome.providerPaymentId,
      receivedAmountMinor: received.amountMinor,
      receivedCurrency: received.currency.toUpperCase(),
      feeAmountMinor: outcome.fee?.amountMinor ?? null,
      feeCurrency: outcome.fee?.currency ?? null,
      settlementAmountMinor: outcome.settlement?.amountMinor ?? null,
      settlementCurrency: outcome.settlement?.currency ?? null,
      lastProviderStatus: outcome.providerStatus,
      reviewReason: null,
      confirmedAt,
    },
  });

  await tx.donation.update({
    where: { id: donation.id },
    data: {
      status: "COMPLETED",
      confirmedAt,
      amountMinor: attempt.expectedAmountMinor,
      amount: minorToLegacyFloat(attempt.expectedAmountMinor),
      currency: attempt.currency,
    },
  });

  if (donation.receiptRequested && donation.donorEmail) {
    const paymentKey = `bachs:${attempt.environment}:${outcome.providerPaymentId ?? attempt.reference}`;
    await tx.receiptDelivery.upsert({
      where: { paymentKey },
      create: { donationId: donation.id, paymentKey, email: donation.donorEmail },
      update: {},
    });
  }

  return "confirmed";
}

export async function applyAttemptOutcome(
  lookup: AttemptLookup,
  outcome: ProviderOutcome
): Promise<ReconcileResult> {
  return prisma.$transaction(async (tx) => {
    const attempt = await findAndLockAttempt(tx, lookup);
    if (!attempt) return "unknown_attempt";

    if (
      lookup.checkoutId &&
      attempt.providerCheckoutId &&
      lookup.checkoutId !== attempt.providerCheckoutId
    ) {
      return holdForReview(tx, attempt, outcome, "Checkout id does not match the stored attempt");
    }

    switch (outcome.kind) {
      case "succeeded":
        return confirm(tx, attempt, outcome);

      case "failed": {
        const moved = await tx.paymentAttempt.updateMany({
          where: { id: attempt.id, status: { in: ["CREATED", "CHECKOUT_OPEN", "EXPIRED"] } },
          data: {
            status: "FAILED",
            lastProviderStatus: outcome.providerStatus,
            providerPaymentId: attempt.providerPaymentId ?? outcome.providerPaymentId,
          },
        });
        if (moved.count === 0) return "ignored";
        await tx.donation.updateMany({
          where: { id: attempt.donationId, status: "PENDING" },
          data: { status: "FAILED" },
        });
        return "failed";
      }

      case "expired": {
        const moved = await tx.paymentAttempt.updateMany({
          where: { id: attempt.id, status: { in: ["CREATED", "CHECKOUT_OPEN"] } },
          data: { status: "EXPIRED", lastProviderStatus: outcome.providerStatus },
        });
        return moved.count === 0 ? "ignored" : "expired";
      }

      case "review":
        if (attempt.status === "REVIEW_REQUIRED") return "review";
        return holdForReview(tx, attempt, outcome, outcome.reason);
    }
  });
}
