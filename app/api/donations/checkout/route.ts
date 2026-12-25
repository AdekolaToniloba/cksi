// app/api/donations/checkout/route.ts
//
// Starts a one-time card donation on the Bachs-hosted checkout. The browser
// receives only the checkout URL and a private status token; the donation is
// confirmed later by the signed webhook, never by this response or a redirect.
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { cardCheckoutSchema } from "@/lib/validations/donation";
import { BachsConfigError } from "@/lib/payments/bachs/config";
import {
  CheckoutPendingError,
  CheckoutRejectedError,
  CheckoutUnavailableError,
  startCardCheckout,
} from "@/lib/payments/checkout";
import { logger } from "@/lib/monitoring/logger";

const UNAVAILABLE =
  "Card donations are temporarily unavailable. You can still donate by bank transfer, or reach us through the contact page.";

export async function POST(request: NextRequest) {
  const limit = await checkRateLimit(RATE_LIMITS.donationCheckout, getClientIP(request));
  if (!limit.success) {
    return NextResponse.json(
      { success: false, error: "Too many attempts. Please wait a minute and try again." },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const parsed = cardCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Please check your details." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  try {
    const { checkoutUrl, statusToken } = await startCardCheckout({
      amountMinor: input.amountMinor,
      currency: input.currency,
      donorName: input.isAnonymous ? null : input.donorName,
      donorEmail: input.donorEmail,
      donorPhone: input.donorPhone,
      isAnonymous: input.isAnonymous,
      receiptRequested: input.receiptRequested,
    });
    return NextResponse.json({ success: true, checkoutUrl, statusToken }, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutUnavailableError || error instanceof BachsConfigError) {
      if (error instanceof BachsConfigError) logger.error("Card checkout misconfigured", { error: error.message });
      return NextResponse.json(
        { success: false, code: "CARD_DONATIONS_UNAVAILABLE", error: UNAVAILABLE },
        { status: 503 }
      );
    }
    if (error instanceof CheckoutRejectedError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    if (error instanceof CheckoutPendingError) {
      return NextResponse.json(
        { success: false, error: "The payment service did not respond. Please try again in a moment." },
        { status: 503, headers: { "Retry-After": "30" } }
      );
    }

    logger.error("Card checkout failed unexpectedly", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
