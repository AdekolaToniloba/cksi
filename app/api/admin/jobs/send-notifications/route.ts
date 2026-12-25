// app/api/admin/jobs/send-notifications/route.ts
//
// Scheduled-system or admin access. Sends queued enquiry and volunteer emails
// (lib/notifications/worker.ts). Callable by a scheduler with
// "Authorization: Bearer $CRON_SECRET" or by a signed-in admin, following
// /api/admin/jobs/send-receipts. Run it every five minutes.
import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { hasCronSecret } from "@/lib/jobs/schedule";
import { processNotifications } from "@/lib/notifications/worker";
import { logger } from "@/lib/monitoring/logger";

export const dynamic = "force-dynamic";

async function run(request: NextRequest) {
  if (!hasCronSecret(request)) {
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
  }

  const started = Date.now();
  try {
    const summary = await processNotifications();
    logger.info("Notification job finished", { ...summary, durationMs: Date.now() - started });
    return NextResponse.json({ success: true, summary });
  } catch (error) {
    logger.error("Notification job failed", { error: error instanceof Error ? error.name : "Unknown error" });
    return NextResponse.json({ success: false, error: "Notification job failed" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return run(request);
}

export async function POST(request: NextRequest) {
  return run(request);
}
