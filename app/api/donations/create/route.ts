// app/api/donations/create/route.ts
import { NextResponse } from "next/server";

const DONATIONS_UNAVAILABLE_MESSAGE =
  "Online card donations are temporarily unavailable while we upgrade our payment system. Please reach us through the contact page and we will help you donate.";

// Paused (SEC-01). New Paystack checkouts are disabled during the move to the
// new payment provider; no donation record or provider session is created.
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      code: "DONATIONS_TEMPORARILY_UNAVAILABLE",
      error: DONATIONS_UNAVAILABLE_MESSAGE,
    },
    { status: 503, headers: { "Retry-After": "86400" } }
  );
}
