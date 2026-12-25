// app/api/admin/donations/transfers/[id]/reject/route.ts
//
// Rejects a transfer notice that cannot be matched to the bank statement.
// Rejection is explicit and audited; notices are never silently deleted.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin, requireAdminAuthAPI } from "@/lib/auth-helpers";
import { transferRejectionSchema } from "@/lib/validations/donation";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Admin access required." }, { status: 403 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const parsed = transferRejectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "A reason is required." },
      { status: 400 }
    );
  }

  const rejected = await prisma.$transaction(async (tx) => {
    const updated = await tx.transferNotification.updateMany({
      where: { id, status: "UNVERIFIED" },
      data: {
        status: "REJECTED",
        reviewNote: parsed.data.note,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
    });
    if (updated.count === 0) return false;

    await tx.adminAuditEvent.create({
      data: {
        actorId: admin.id,
        action: "donation.transfer_notice.rejected",
        targetType: "TransferNotification",
        targetId: id,
        details: { note: parsed.data.note },
      },
    });
    return true;
  });

  if (!rejected) {
    return NextResponse.json(
      { success: false, error: "That notice was already reviewed or does not exist." },
      { status: 409 }
    );
  }

  return NextResponse.json({ success: true });
}
