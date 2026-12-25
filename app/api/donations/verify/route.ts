// app/api/donations/verify/route.ts
import { NextResponse } from "next/server";

// Retired (SEC-01). This endpoint used to forward a caller-supplied reference to
// the Paystack API with CKSI's secret key and echo the provider response back.
// Legacy Paystack outcomes are reconciled only through the signed webhook.
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      code: "ENDPOINT_RETIRED",
      error: "Payment verification through this endpoint is no longer available.",
    },
    { status: 410 }
  );
}
