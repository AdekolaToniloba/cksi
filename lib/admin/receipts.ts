// lib/admin/receipts.ts
//
// Admin view of the donation receipt outbox (ReceiptDelivery). Sending stays in
// lib/receipts/sender.ts; this module only lists deliveries and re-queues a
// failed one after an audited staff decision.
import "server-only";
import { ReceiptStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/admin/actions";

export const RECEIPT_PAGE_SIZE = 20;

export function parseReceiptStatus(value: string | null | undefined): ReceiptStatus | undefined {
  return value && (Object.values(ReceiptStatus) as string[]).includes(value) ? (value as ReceiptStatus) : undefined;
}

const RECEIPT_SELECT = {
  id: true,
  email: true,
  status: true,
  attempts: true,
  lastError: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true,
  donation: { select: { paymentReference: true, currency: true, amountMinor: true, amount: true } },
} satisfies Prisma.ReceiptDeliverySelect;

export type ReceiptRow = Prisma.ReceiptDeliveryGetPayload<{ select: typeof RECEIPT_SELECT }>;

export async function listReceipts(status: ReceiptStatus | undefined, page: number) {
  const where: Prisma.ReceiptDeliveryWhereInput = status ? { status } : {};
  const [total, rows, counts] = await Promise.all([
    prisma.receiptDelivery.count({ where }),
    prisma.receiptDelivery.findMany({
      where,
      select: RECEIPT_SELECT,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * RECEIPT_PAGE_SIZE,
      take: RECEIPT_PAGE_SIZE,
    }),
    prisma.receiptDelivery.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const byStatus = Object.fromEntries(Object.values(ReceiptStatus).map((s) => [s, 0])) as Record<ReceiptStatus, number>;
  for (const group of counts) byStatus[group.status] = group._count._all;
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / RECEIPT_PAGE_SIZE)), byStatus };
}

export type RetryOutcome = "requeued" | "not_failed";

/**
 * Re-queues a FAILED receipt with a fresh attempt budget. Only a FAILED row
 * moves, so a double click or two admins cannot queue it twice.
 */
export async function requeueFailedReceipt(receiptId: string, actorId: string): Promise<RetryOutcome> {
  return prisma.$transaction(async (tx) => {
    const moved = await tx.receiptDelivery.updateMany({
      where: { id: receiptId, status: "FAILED" },
      data: { status: "PENDING", attempts: 0, lastError: null },
    });
    if (moved.count === 0) return "not_failed";
    await recordAudit(
      { actorId, action: "donation.receipt.requeued", targetType: "ReceiptDelivery", targetId: receiptId },
      tx
    );
    return "requeued";
  });
}
