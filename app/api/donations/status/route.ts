// app/api/donations/status/route.ts
//
// Donor-facing status check (DON-03/DON-10). Requires the private token issued
// when the checkout started (sent in the body, so it stays out of URLs and
// access logs) and returns only local, minimal status: no donor or provider
// records. While a checkout is still open it asks Bachs once for an update,
// through the central reconciliation service, in case the webhook is late.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { statusLookupSchema } from "@/lib/validations/donation";
import { hashStatusToken } from "@/lib/payments/checkout";
import { getBachsConfig } from "@/lib/payments/bachs/config";
import { getCheckoutSession } from "@/lib/payments/bachs/client";
import { outcomeFromCheckoutSession } from "@/lib/payments/bachs/outcomes";
import { applyAttemptOutcome } from "@/lib/payments/reconcile";
import { minorToMajorString } from "@/lib/money";
import { logger } from "@/lib/monitoring/logger";
import type { PaymentAttemptStatus } from "@prisma/client";

type PublicStatus = "pending" | "confirmed" | "failed" | "expired" | "under_review";

const PUBLIC_STATUS: Record<PaymentAttemptStatus, PublicStatus> = {
  CREATED: "pending",
  CHECKOUT_OPEN: "pending",
  SUCCEEDED: "confirmed",
  FAILED: "failed",
  CREATION_FAILED: "failed",
  EXPIRED: "expired",
  REVIEW_REQUIRED: "under_review",
};

const REFRESH_AFTER_MS = 15_000;

export async function POST(request: NextRequest) {
  const limit = await checkRateLimit(RATE_LIMITS.donationStatus, getClientIP(request));
  if (!limit.success) {
    return NextResponse.json(
      { success: false, error: "Too many requests." },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const parsed = statusLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Donation not found." }, { status: 404 });
  }

  const tokenHash = hashStatusToken(parsed.data.token);
  let attempt = await prisma.paymentAttempt.findUnique({ where: { statusTokenHash: tokenHash } });
  if (!attempt) {
    return NextResponse.json({ success: false, error: "Donation not found." }, { status: 404 });
  }

  const stillOpen = attempt.status === "CHECKOUT_OPEN" && attempt.providerCheckoutId;
  const oldEnough = Date.now() - attempt.createdAt.getTime() > REFRESH_AFTER_MS;
  if (stillOpen && oldEnough) {
    try {
      const config = getBachsConfig();
      if (config.environment === attempt.environment) {
        const session = await getCheckoutSession(config, attempt.providerCheckoutId!);
        const outcome = outcomeFromCheckoutSession(session);
        if (outcome) {
          await applyAttemptOutcome(
            { environment: attempt.environment, reference: attempt.reference, checkoutId: attempt.providerCheckoutId },
            outcome
          );
          attempt = (await prisma.paymentAttempt.findUnique({ where: { id: attempt.id } })) ?? attempt;
        }
      }
    } catch (error) {
      // A provider outage must not look like a failed payment.
      logger.warn("Could not refresh checkout status from Bachs", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return NextResponse.json({
    success: true,
    status: PUBLIC_STATUS[attempt.status],
    amount: minorToMajorString(attempt.expectedAmountMinor),
    currency: attempt.currency,
  });
}
