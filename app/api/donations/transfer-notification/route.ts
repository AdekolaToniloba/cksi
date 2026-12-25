// app/api/donations/transfer-notification/route.ts
//
// Optional "I've made a transfer" notice for direct transfers to CKSI's UBA
// account (DON-04). It is only a claim: it is stored as UNVERIFIED and never
// counts as a donation until an admin matches it to the bank statement.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { transferNotificationSchema } from "@/lib/validations/donation";
import { logger } from "@/lib/monitoring/logger";

export async function POST(request: NextRequest) {
  const limit = await checkRateLimit(RATE_LIMITS.transferNotification, getClientIP(request));
  if (!limit.success) {
    return NextResponse.json(
      { success: false, error: "Too many requests. Please wait a minute and try again." },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const parsed = transferNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Please check your details." },
      { status: 400 }
    );
  }

  try {
    await prisma.transferNotification.create({
      data: {
        amountMinor: parsed.data.amountMinor,
        currency: parsed.data.currency,
        transferDate: new Date(`${parsed.data.transferDate}T00:00:00Z`),
        senderName: parsed.data.senderName,
        email: parsed.data.email,
      },
    });
  } catch (error) {
    logger.error("Could not save transfer notification", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      { success: false, error: "We could not save your notice. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      message:
        "Thank you. We will confirm your donation once the transfer appears in our bank account.",
    },
    { status: 201 }
  );
}
