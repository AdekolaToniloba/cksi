// lib/receipts/sender.ts
//
// Works through the ReceiptDelivery outbox (DON-10).
// - Each row is claimed with a conditional update on its attempt counter and
//   update time. A claimed row (PENDING with attempts > 0) is in flight and is
//   skipped by other workers until RECEIPT_CLAIM_TTL_MS has passed, so two
//   workers running at once cannot both send the same receipt.
// - Only donations that are still COMPLETED get a receipt; anything else is
//   marked SKIPPED.
// - Failures are retried with growing gaps, up to MAX_ATTEMPTS, and stay FAILED
//   (visible to admins) after that.
// Delivery is at-least-once: if the process dies after the SMTP server accepted
// a message but before SENT is saved, that one receipt may be sent again.
import "server-only";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";
import { getMailTransport, type MailTransport } from "@/lib/mail/transport";
import { getSiteOrigin } from "@/lib/payments/bachs/config";
import { renderDonationReceipt } from "./render";

export const MAX_RECEIPT_ATTEMPTS = 5;
/**
 * A claimed row stays PENDING with its attempt counted while the worker sends.
 * Other workers leave it alone until this long after the claim, so a worker
 * that stopped mid-send is recovered without letting two live workers send.
 */
export const RECEIPT_CLAIM_TTL_MS = 10 * 60_000;
const BASE_BACKOFF_MS = 5 * 60_000;

/** Wait before retry n (n = attempts already made): 5, 20, 45, 80 minutes. */
export function retryDelayMs(attempts: number): number {
  return BASE_BACKOFF_MS * attempts * attempts;
}

export type ReceiptRunSummary = { sent: number; failed: number; skipped: number; notDue: number };

/** Error type and SMTP codes only; never the envelope, addresses or message content. */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "Unknown error";
  const code = (error as { code?: unknown }).code;
  const responseCode = (error as { responseCode?: unknown }).responseCode;
  // SMTP errors can echo the envelope; keep only the error type and codes.
  return [error.name, typeof code === "string" ? code : null, typeof responseCode === "number" ? responseCode : null]
    .filter(Boolean)
    .join(" ")
    .slice(0, 200);
}

export async function sendPendingReceipts(
  options: { limit?: number; now?: Date; transport?: MailTransport } = {}
): Promise<ReceiptRunSummary> {
  const now = options.now ?? new Date();
  const summary: ReceiptRunSummary = { sent: 0, failed: 0, skipped: 0, notDue: 0 };

  const candidates = await prisma.receiptDelivery.findMany({
    where: {
      OR: [
        { status: "PENDING", attempts: 0 },
        { status: "FAILED", attempts: { lt: MAX_RECEIPT_ATTEMPTS } },
        // Claimed by a worker that never finished.
        { status: "PENDING", attempts: { gt: 0, lt: MAX_RECEIPT_ATTEMPTS }, updatedAt: { lt: new Date(now.getTime() - RECEIPT_CLAIM_TTL_MS) } },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: options.limit ?? 20,
    include: { donation: true },
  });
  if (candidates.length === 0) return summary;

  const transport = options.transport ?? getMailTransport();
  const siteOrigin = getSiteOrigin();

  for (const receipt of candidates) {
    if (receipt.status === "FAILED" && receipt.updatedAt.getTime() + retryDelayMs(receipt.attempts) > now.getTime()) {
      summary.notDue += 1;
      continue;
    }

    const claimed = await prisma.receiptDelivery.updateMany({
      where: { id: receipt.id, status: receipt.status, attempts: receipt.attempts, updatedAt: receipt.updatedAt },
      data: { attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue; // another worker has it

    const donation = receipt.donation;
    if (donation.status !== "COMPLETED" || !donation.confirmedAt || donation.amountMinor === null) {
      await prisma.receiptDelivery.update({
        where: { id: receipt.id },
        data: { status: "SKIPPED", lastError: "Donation is not confirmed" },
      });
      summary.skipped += 1;
      continue;
    }

    try {
      const content = renderDonationReceipt({
        donorName: donation.donorName,
        isAnonymous: donation.isAnonymous,
        amountMinor: donation.amountMinor,
        currency: donation.currency,
        method: donation.method,
        reference: donation.paymentReference,
        confirmedAt: donation.confirmedAt,
        siteOrigin,
      });

      await transport.send({
        to: receipt.email,
        ...content,
        headers: { "X-Entity-Ref-ID": receipt.paymentKey },
      });

      await prisma.receiptDelivery.update({
        where: { id: receipt.id },
        data: { status: "SENT", sentAt: new Date(), lastError: null },
      });
      summary.sent += 1;
    } catch (error) {
      await prisma.receiptDelivery.update({
        where: { id: receipt.id },
        data: { status: "FAILED", lastError: describeError(error) },
      });
      logger.warn("Receipt email failed; will retry", {
        receiptId: receipt.id,
        attempt: receipt.attempts + 1,
        error: describeError(error),
      });
      summary.failed += 1;
    }
  }

  return summary;
}
