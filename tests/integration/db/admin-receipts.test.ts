import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/prisma";
import { requeueFailedReceipt } from "@/lib/admin/receipts";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const RUN = randomUUID().replace(/-/g, "").slice(0, 8);
const ACTOR = `actor_${RUN}`;

async function receipt(status: "FAILED" | "PENDING") {
  const id = randomUUID().replace(/-/g, "");
  const donation = await prisma.donation.create({
    data: {
      donorEmail: `requeue_${RUN}@example.com`,
      amount: 100,
      amountMinor: 10000n,
      paymentReference: `rq_${RUN}_${id}`,
      provider: "BACHS",
      status: "COMPLETED",
      confirmedAt: new Date(),
    },
  });
  return prisma.receiptDelivery.create({
    data: { donationId: donation.id, paymentKey: `rq:${RUN}:${id}`, email: donation.donorEmail, status, attempts: status === "FAILED" ? 5 : 0, lastError: status === "FAILED" ? "Error ECONNECTION" : null },
  });
}

describe.skipIf(!hasTestDatabase)("receipt re-queue (real database)", { timeout: 30_000 }, () => {
  afterAll(async () => {
    const donations = await prisma.donation.findMany({ where: { paymentReference: { startsWith: `rq_${RUN}_` } }, select: { id: true } });
    const ids = donations.map((d) => d.id);
    await prisma.receiptDelivery.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.donation.deleteMany({ where: { id: { in: ids } } });
    await prisma.adminAuditEvent.deleteMany({ where: { actorId: ACTOR } });
    await prisma.$disconnect();
  });

  it("re-queues a failed receipt once, with a fresh attempt budget and an audit event", async () => {
    const row = await receipt("FAILED");
    const outcomes = await Promise.all([requeueFailedReceipt(row.id, ACTOR), requeueFailedReceipt(row.id, ACTOR)]);

    expect(outcomes.sort()).toEqual(["not_failed", "requeued"]);
    expect(await prisma.receiptDelivery.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({ status: "PENDING", attempts: 0, lastError: null });
    expect(await prisma.adminAuditEvent.count({ where: { actorId: ACTOR, targetId: row.id, action: "donation.receipt.requeued" } })).toBe(1);
  });

  it("leaves a receipt that is not failed alone", async () => {
    const row = await receipt("PENDING");
    expect(await requeueFailedReceipt(row.id, ACTOR)).toBe("not_failed");
    expect(await prisma.adminAuditEvent.count({ where: { actorId: ACTOR, targetId: row.id } })).toBe(0);
  });
});
