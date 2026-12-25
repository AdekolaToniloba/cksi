// app/api/admin/jobs/reconcile-payments/route.ts
//
// Runs payment recovery (lib/payments/recovery.ts). Callable by a scheduler
// with "Authorization: Bearer $CRON_SECRET" (the header Vercel Cron sends) or
// by a signed-in admin. GET is accepted because Vercel Cron uses GET.
import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { recoverPayments } from "@/lib/payments/recovery";
import { hasCronSecret } from "@/lib/jobs/schedule";
import { logger } from "@/lib/monitoring/logger";

export const dynamic = "force-dynamic";

async function run(request: NextRequest) {
  if (!hasCronSecret(request)) {
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
  }

  try {
    const summary = await recoverPayments();
    logger.info("Payment recovery finished", summary);
    return NextResponse.json({ success: true, summary });
  } catch (error) {
    logger.error("Payment recovery failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json({ success: false, error: "Recovery failed" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return run(request);
}

export async function POST(request: NextRequest) {
  return run(request);
}
