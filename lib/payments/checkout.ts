// lib/payments/checkout.ts
//
// Starts a Bachs-hosted card checkout for a one-time donation (DON-07).
// The donation and payment attempt are saved BEFORE Bachs is called, with an
// idempotency key tied to the attempt, so:
// - a timeout is retried with the same key and cannot create a second checkout;
// - if Bachs succeeded but saving its reply failed, the recovery job replays the
//   identical request (same key, same body) and stores the same checkout.
import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Donation, PaymentAttempt } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { minorToLegacyFloat, minorToMajorString, type SupportedCurrency } from "@/lib/money";
import { logger } from "@/lib/monitoring/logger";
import { getBachsConfig, getSiteOrigin, type BachsConfig } from "./bachs/config";
import {
  BachsApiError,
  createCheckoutSession,
  type CheckoutSessionRequest,
  type CreatedCheckout,
} from "./bachs/client";

const CHECKOUT_LIFETIME_MINUTES = 60;

export class CheckoutUnavailableError extends Error {}
export class CheckoutRejectedError extends Error {}
/** Bachs did not answer; the outcome is unknown and recovery will settle it. */
export class CheckoutPendingError extends Error {}

export type CardCheckoutInput = {
  amountMinor: bigint;
  currency: SupportedCurrency;
  donorName: string | null;
  donorEmail: string;
  donorPhone: string | null;
  isAnonymous: boolean;
  receiptRequested: boolean;
};

export function hashStatusToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Deterministic: the recovery job must be able to rebuild the exact request. */
export function buildCheckoutRequest(
  attempt: Pick<PaymentAttempt, "reference" | "idempotencyKey" | "currency" | "expectedAmountMinor" | "method">,
  donation: Pick<Donation, "id" | "donorEmail" | "donorName" | "donorPhone">,
  siteOrigin: string
): CheckoutSessionRequest {
  return {
    reference: attempt.reference,
    idempotencyKey: attempt.idempotencyKey,
    currency: attempt.currency as "NGN" | "USD",
    amount: minorToMajorString(attempt.expectedAmountMinor),
    paymentMethodTypes: [attempt.method === "USD_CARD" ? "USD_CARD" : "NGN_CARD"],
    customer: {
      email: donation.donorEmail,
      name: donation.donorName?.trim() || "CKSI donor",
      ...(donation.donorPhone && { phone_number: donation.donorPhone }),
    },
    // Identifiers only; no donor details in provider metadata.
    metadata: { donation_id: donation.id, attempt_reference: attempt.reference },
    successUrl: `${siteOrigin}/donate/success`,
    cancelUrl: `${siteOrigin}/donate?cancelled=1`,
    expiresInMinutes: CHECKOUT_LIFETIME_MINUTES,
  };
}

export async function saveCreatedCheckout(attemptId: string, checkout: CreatedCheckout) {
  await prisma.paymentAttempt.updateMany({
    where: { id: attemptId, status: "CREATED" },
    data: {
      status: "CHECKOUT_OPEN",
      providerCheckoutId: checkout.checkout_id,
      checkoutUrl: checkout.checkout_url,
      checkoutExpiresAt: checkout.expires_at ? new Date(checkout.expires_at) : null,
      lastProviderStatus: checkout.status,
    },
  });
}

async function createWithRetry(config: BachsConfig, request: CheckoutSessionRequest) {
  try {
    return await createCheckoutSession(config, request);
  } catch (error) {
    if (error instanceof BachsApiError && error.isRetryable) {
      // Same key and body: Bachs returns the original checkout if it was created.
      return createCheckoutSession(config, request);
    }
    throw error;
  }
}

function rejectionMessage(error: BachsApiError): string {
  if (error.errorCode === "DEPOSIT_LIMIT_EXCEEDED") {
    const details = error.details as { max_allowed_amount?: unknown; currency?: unknown } | null;
    const max = typeof details?.max_allowed_amount === "string" ? details.max_allowed_amount : null;
    const currency = typeof details?.currency === "string" ? details.currency : "";
    return max
      ? `This amount is above the maximum we can accept in one card payment (${currency} ${max}). Please donate a smaller amount or contact us.`
      : "This amount is above the maximum we can accept in one card payment.";
  }
  return "We could not start the card payment. Please check your details and try again.";
}

export async function startCardCheckout(
  input: CardCheckoutInput
): Promise<{ checkoutUrl: string; statusToken: string }> {
  const config = getBachsConfig();
  if (!config.checkoutEnabled) {
    throw new CheckoutUnavailableError("Card donations are not enabled");
  }
  const siteOrigin = getSiteOrigin();

  const statusToken = randomBytes(32).toString("base64url");
  const id = randomUUID().replace(/-/g, "");
  const reference = `cksi_pay_${id}`;

  const { donation, attempt } = await prisma.$transaction(async (tx) => {
    const donation = await tx.donation.create({
      data: {
        donorName: input.donorName,
        donorEmail: input.donorEmail,
        donorPhone: input.donorPhone,
        amountMinor: input.amountMinor,
        amount: minorToLegacyFloat(input.amountMinor),
        currency: input.currency,
        paymentReference: `cksi_don_${id}`,
        provider: "BACHS",
        method: input.currency === "USD" ? "USD_CARD" : "NGN_CARD",
        isAnonymous: input.isAnonymous,
        receiptRequested: input.receiptRequested,
        donationType: "ONE_TIME",
      },
    });
    const attempt = await tx.paymentAttempt.create({
      data: {
        donationId: donation.id,
        provider: "BACHS",
        environment: config.environment,
        reference,
        idempotencyKey: `checkout_${reference}`,
        method: donation.method ?? "NGN_CARD",
        expectedAmountMinor: input.amountMinor,
        currency: input.currency,
        statusTokenHash: hashStatusToken(statusToken),
      },
    });
    return { donation, attempt };
  });

  const request = buildCheckoutRequest(attempt, donation, siteOrigin);

  let checkout: CreatedCheckout;
  try {
    checkout = await createWithRetry(config, request);
  } catch (error) {
    if (error instanceof BachsApiError && !error.isRetryable) {
      await prisma.$transaction([
        prisma.paymentAttempt.update({
          where: { id: attempt.id },
          data: { status: "CREATION_FAILED", lastProviderStatus: error.errorCode ?? String(error.status) },
        }),
        prisma.donation.update({ where: { id: donation.id }, data: { status: "FAILED" } }),
      ]);
      logger.warn("Bachs rejected checkout creation", {
        reference,
        errorCode: error.errorCode,
        status: error.status,
        // Bachs' explanation (e.g. "success_url must be a publicly accessible URL"); logged, never shown to donors.
        detail: error.detail,
      });
      throw new CheckoutRejectedError(rejectionMessage(error));
    }
    logger.error("Bachs checkout creation outcome unknown; left for recovery", { reference });
    throw new CheckoutPendingError("Payment provider did not respond");
  }

  try {
    await saveCreatedCheckout(attempt.id, checkout);
  } catch (error) {
    // Bachs has the checkout; recovery replays the same request to store it.
    logger.error("Checkout created but not saved; recovery will store it", {
      reference,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }

  return { checkoutUrl: checkout.checkout_url, statusToken };
}
