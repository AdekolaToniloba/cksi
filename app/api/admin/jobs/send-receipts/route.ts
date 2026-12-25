// app/api/admin/jobs/send-receipts/route.ts
//
// Sends queued donation receipts (lib/receipts/sender.ts). Callable by a
// scheduler with "Authorization: Bearer $CRON_SECRET" or by a signed-in admin.
import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { hasCronSecret } from "@/lib/jobs/schedule";
import { MailConfigError } from "@/lib/mail/transport";
import { sendPendingReceipts } from "@/lib/receipts/sender";
import { logger } from "@/lib/monitoring/logger";

export const dynamic = "force-dynamic";

async function run(request: NextRequest) {
  if (!hasCronSecret(request)) {
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
  }

  try {
    const summary = await sendPendingReceipts();
    logger.info("Receipt job finished", summary);
    return NextResponse.json({ success: true, summary });
  } catch (error) {
    const message = error instanceof MailConfigError ? "Email is not configured" : "Receipt job failed";
    logger.error(message, { error: error instanceof Error ? error.message : "Unknown error" });
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return run(request);
}

export async function POST(request: NextRequest) {
  return run(request);
}
