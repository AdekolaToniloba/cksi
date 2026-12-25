import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/prisma";
import { MAX_RECEIPT_ATTEMPTS, RECEIPT_CLAIM_TTL_MS, retryDelayMs, sendPendingReceipts } from "@/lib/receipts/sender";
import type { MailMessage, MailTransport } from "@/lib/mail/transport";

// Real PostgreSQL; the SMTP transport is a fake, so no email is ever sent.
const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const RUN = randomUUID().replace(/-/g, "").slice(0, 8);

// Other test files share the database, so assertions only look at this run's receipts.
function fakeTransport(failWith?: Error) {
  const sent: MailMessage[] = [];
  const transport: MailTransport = {
    send: vi.fn(async (message: MailMessage) => {
      if (failWith) throw failWith;
      sent.push(message);
      return { messageId: `msg_${sent.length}` };
    }),
  };
  return { transport, sent };
}

async function queueReceipt(status: "COMPLETED" | "PENDING" = "COMPLETED") {
  const id = randomUUID().replace(/-/g, "");
  const donation = await prisma.donation.create({
    data: {
      donorEmail: `receipt_${RUN}@example.com`,
      donorName: "Receipt Tester",
      amount: 100,
      amountMinor: 10000n,
      currency: "NGN",
      paymentReference: `rc_${RUN}_${id}`,
      provider: "BACHS",
      method: "NGN_CARD",
      status,
      confirmedAt: status === "COMPLETED" ? new Date() : null,
      receiptRequested: true,
    },
  });
  return prisma.receiptDelivery.create({
    data: { donationId: donation.id, paymentKey: `test:${RUN}:${id}`, email: donation.donorEmail },
  });
}

describe.skipIf(!hasTestDatabase)("receipt outbox (real database)", { timeout: 60_000 }, () => {
  beforeAll(() => {
    process.env.SITE_URL = "https://cksi.org";
  });

  afterAll(async () => {
    const donations = await prisma.donation.findMany({ where: { paymentReference: { startsWith: `rc_${RUN}_` } }, select: { id: true } });
    const ids = donations.map((donation) => donation.id);
    await prisma.receiptDelivery.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.donation.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });

  it("sends a queued receipt once and records it", async () => {
    const receipt = await queueReceipt();
    const { transport, sent } = fakeTransport();

    await sendPendingReceipts({ transport, limit: 100 });
    await sendPendingReceipts({ transport, limit: 100 });

    const mine = sent.filter((message) => message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ to: receipt.email, headers: { "X-Entity-Ref-ID": receipt.paymentKey } });
    const saved = await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } });
    expect(saved).toMatchObject({ status: "SENT", attempts: 1, lastError: null });
    expect(saved.sentAt).not.toBeNull();
  });

  it("sends each receipt once even when two workers run at the same time", async () => {
    const receipts = [await queueReceipt(), await queueReceipt()];
    const { transport, sent } = fakeTransport();

    await Promise.all([sendPendingReceipts({ transport, limit: 100 }), sendPendingReceipts({ transport, limit: 100 })]);

    for (const receipt of receipts) {
      const copies = sent.filter((message) => message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey);
      expect(copies).toHaveLength(1);
    }
  });

  it("does not send again when a second worker starts while the first is still sending", async () => {
    const receipt = await queueReceipt();
    const sent: MailMessage[] = [];
    let nested: Promise<unknown> | null = null;
    // The first worker has claimed the receipt and is mid-send when a second worker reads the outbox.
    const transport: MailTransport = {
      send: vi.fn(async (message: MailMessage) => {
        if (message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey && !nested) {
          nested = sendPendingReceipts({ transport, limit: 100 });
          await nested;
        }
        sent.push(message);
        return { messageId: `msg_${sent.length}` };
      }),
    };

    await sendPendingReceipts({ transport, limit: 100 });

    expect(sent.filter((message) => message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey)).toHaveLength(1);
    expect(await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } })).toMatchObject({ status: "SENT", attempts: 1 });
  });

  it("recovers a receipt whose worker stopped after claiming it", async () => {
    const receipt = await queueReceipt();
    // A crashed worker leaves the row claimed (attempt counted, still PENDING).
    await prisma.receiptDelivery.update({ where: { id: receipt.id }, data: { attempts: 1 } });
    const { transport, sent } = fakeTransport();
    const mine = () => sent.filter((message) => message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey);

    await sendPendingReceipts({ transport, limit: 100 });
    expect(mine()).toHaveLength(0);

    await sendPendingReceipts({ transport, limit: 100, now: new Date(Date.now() + RECEIPT_CLAIM_TTL_MS + 1000) });
    expect(mine()).toHaveLength(1);
    expect(await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } })).toMatchObject({ status: "SENT", attempts: 2 });
  });

  it("skips receipts for donations that are not confirmed", async () => {
    const receipt = await queueReceipt("PENDING");
    const { transport, sent } = fakeTransport();

    await sendPendingReceipts({ transport, limit: 100 });

    expect(sent.filter((message) => message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey)).toHaveLength(0);
    expect((await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } })).status).toBe("SKIPPED");
  });

  it("retries a failed send only after the back-off, and stops after the maximum", async () => {
    const receipt = await queueReceipt();
    const smtpError = Object.assign(new Error("Mailbox unavailable for alice@example.com"), { responseCode: 550 });

    await sendPendingReceipts({ transport: fakeTransport(smtpError).transport, limit: 100 });
    let saved = await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } });
    expect(saved).toMatchObject({ status: "FAILED", attempts: 1 });
    expect(saved.lastError).not.toContain("alice@example.com");

    const early = fakeTransport();
    await sendPendingReceipts({ transport: early.transport, now: new Date(), limit: 100 });
    expect((await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } })).status).toBe("FAILED");

    const later = new Date(saved.updatedAt.getTime() + retryDelayMs(1) + 1_000);
    await sendPendingReceipts({ transport: fakeTransport().transport, now: later, limit: 100 });
    expect((await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } })).status).toBe("SENT");

    await prisma.receiptDelivery.update({ where: { id: receipt.id }, data: { status: "FAILED", attempts: MAX_RECEIPT_ATTEMPTS } });
    const exhausted = fakeTransport();
    await sendPendingReceipts({ transport: exhausted.transport, now: new Date(Date.now() + 86_400_000), limit: 100 });
    expect(exhausted.sent.filter((message) => message.headers?.["X-Entity-Ref-ID"] === receipt.paymentKey)).toHaveLength(0);
    saved = await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: receipt.id } });
    expect(saved.status).toBe("FAILED");
  });
});
