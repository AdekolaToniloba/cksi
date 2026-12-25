// app/api/admin/donations/transfers/confirm/route.ts
//
// Records a transfer that CKSI's bank statement shows arrived in the UBA
// account (DON-05). This, not the donor's notice, is what makes a direct
// transfer a confirmed donation.
// - The bank transaction reference is unique: retries or two admins confirming
//   the same statement line cannot count it twice (409).
// - A notice is linked only if it is still UNVERIFIED; otherwise 409.
// - Every confirmation is written to the admin audit log in the same transaction.
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin, requireAdminAuthAPI } from "@/lib/auth-helpers";
import { transferConfirmationSchema } from "@/lib/validations/donation";
import { minorToLegacyFloat, minorToMajorString } from "@/lib/money";
import { logger } from "@/lib/monitoring/logger";
import { runAfterResponse } from "@/lib/jobs/schedule";
import { sendPendingReceipts } from "@/lib/receipts/sender";

class ConflictError extends Error {}

export async function POST(request: NextRequest) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Admin access required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const parsed = transferConfirmationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Please check the details." },
      { status: 400 }
    );
  }
  const input = parsed.data;

  try {
    const donation = await prisma.$transaction(async (tx) => {
      let notification = null;
      if (input.notificationId) {
        const matched = await tx.transferNotification.updateMany({
          where: { id: input.notificationId, status: "UNVERIFIED" },
          data: { status: "MATCHED", reviewedById: admin.id, reviewedAt: new Date() },
        });
        if (matched.count === 0) {
          throw new ConflictError("That notice was already reviewed or does not exist.");
        }
        notification = await tx.transferNotification.findUniqueOrThrow({
          where: { id: input.notificationId },
        });
      }

      const donorEmail = input.donorEmail ?? notification?.email ?? "";
      const created = await tx.donation.create({
        data: {
          donorName: input.donorName ?? notification?.senderName ?? null,
          donorEmail,
          amountMinor: input.amountMinor,
          amount: minorToLegacyFloat(input.amountMinor),
          currency: "NGN",
          paymentReference: `cksi_bank_${randomUUID().replace(/-/g, "")}`,
          provider: "BANK_TRANSFER",
          method: "BANK_TRANSFER",
          status: "COMPLETED",
          confirmedAt: new Date(),
          receiptRequested: input.receiptRequested && donorEmail !== "",
        },
      });

      await tx.manualTransferConfirmation.create({
        data: {
          donationId: created.id,
          notificationId: notification?.id ?? null,
          bankTransactionRef: input.bankTransactionRef,
          amountMinor: input.amountMinor,
          currency: "NGN",
          receivedAt: new Date(`${input.receivedAt}T00:00:00Z`),
          note: input.note ?? null,
          confirmedById: admin.id,
        },
      });

      if (notification) {
        await tx.transferNotification.update({
          where: { id: notification.id },
          data: { donationId: created.id },
        });
      }

      if (created.receiptRequested) {
        await tx.receiptDelivery.create({
          data: {
            donationId: created.id,
            paymentKey: `bank:${input.bankTransactionRef}`,
            email: donorEmail,
          },
        });
      }

      await tx.adminAuditEvent.create({
        data: {
          actorId: admin.id,
          action: "donation.bank_transfer.confirmed",
          targetType: "Donation",
          targetId: created.id,
          details: {
            bankTransactionRef: input.bankTransactionRef,
            amountMinor: input.amountMinor.toString(),
            notificationId: notification?.id ?? null,
          },
        },
      });

      return created;
    });

    if (donation.receiptRequested) {
      runAfterResponse("send-receipts", () => sendPendingReceipts({ limit: 5 }));
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          donationId: donation.id,
          amount: minorToMajorString(input.amountMinor),
          currency: "NGN",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ConflictError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "This bank transaction has already been recorded." },
        { status: 409 }
      );
    }
    logger.error("Bank transfer confirmation failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      { success: false, error: "Could not record the transfer. Please try again." },
      { status: 500 }
    );
  }
}
