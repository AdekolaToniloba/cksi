/*
 * GOOGLE SHEETS SETUP for Newsletter tab:
 *
 * Add header row to Newsletter tab:
 * A1: Timestamp | B1: Email | C1: Source | D1: Status
 *
 * Source values will be:
 * "footer", "volunteer-form", "donate-form"
 *
 * Share the same sheet with the service account.
 * Use the same Sheet ID as CONTACT_SHEET_ID if using
 * the same Google Sheet — just set NEWSLETTER_SHEET_ID
 * to the same value.
 *
 * Required env vars:
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL= (same as contact route)
 *   GOOGLE_PRIVATE_KEY= (same as contact route)
 *   NEWSLETTER_SHEET_ID= (can be same sheet, different tab)
 */

import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { appendSheetRow, SheetsNotConfiguredError } from "@/lib/google-sheets";
import { newsletterSubscriptionSchema } from "@/lib/validations/contact";

export async function POST(request: NextRequest) {
  try {
    // Rate limiting — 5 per minute per IP
    const ip = getClientIP(request);
    const limit = await checkRateLimit(RATE_LIMITS.newsletter, ip);
    if (!limit.success) {
      return NextResponse.json(
        { success: false, message: "Too many requests." },
        { status: 429, headers: rateLimitHeaders(limit) }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 }
      );
    }

    const parsed = newsletterSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await appendSheetRow(process.env.NEWSLETTER_SHEET_ID, "Newsletter!A:D", [
      new Date().toISOString(), // Column A: Timestamp
      parsed.data.email, // Column B: Email
      parsed.data.source, // Column C: Source
      "Active", // Column D: Status
    ]);

    return NextResponse.json({
      success: true,
      message: "You have been subscribed to CKSI updates.",
    });
  } catch (error) {
    if (error instanceof SheetsNotConfiguredError) {
      console.error("[NEWSLETTER API] Newsletter destination is not configured");
      return NextResponse.json(
        { success: false, message: "Newsletter sign-up is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("[NEWSLETTER API] Error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { success: false, message: "Failed to subscribe. Please try again." },
      { status: 500 }
    );
  }
}
