import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { applyAttemptOutcome } from "@/lib/payments/reconcile";
import {
  buildDonationWhere,
  classifyDonation,
  countNeedsReconciliation,
  exportDonations,
  listDonations,
  summarizeConfirmedGifts,
  type DonationFilter,
} from "@/lib/admin/donation-reporting";
import { lagosMidnight } from "@/lib/admin/time";
import { GET as listRoute } from "@/app/api/donations/list/route";
import { GET as exportRoute } from "@/app/api/donations/export/route";
import { mockSession } from "@/tests/helpers/auth";
import { createRouteRequest } from "@/tests/helpers/routes";

// Real PostgreSQL. Other test files share the database, so every fixture row is
// dated on a run-specific Lagos day in 2003 and the assertions filter on it.
const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const RUN = randomUUID().replace(/-/g, "").slice(0, 10);
const dayOfYear = (Number.parseInt(RUN.slice(0, 6), 16) % 360) + 1;
const DAY = new Date(Date.UTC(2003, 0, dayOfYear)).toISOString().slice(0, 10);
const AT = new Date(lagosMidnight(DAY).getTime() + 12 * 3_600_000); // noon in Lagos
const FILTER: DonationFilter = { from: DAY, to: DAY, review: false };
const EXTRA_PENDING = 21;

let adminId = "";

async function cardDonation(currency: "NGN" | "USD", amountMinor: bigint, environment: "LIVE" | "SANDBOX") {
  const id = randomUUID().replace(/-/g, "");
  const donation = await prisma.donation.create({
    data: {
      donorEmail: `report_${RUN}@example.com`,
      donorName: "Report Tester",
      amount: Number(amountMinor) / 100,
      amountMinor,
      currency,
      paymentReference: `rp_${RUN}_${id}`,
      provider: "BACHS",
      method: currency === "NGN" ? "NGN_CARD" : "USD_CARD",
      createdAt: AT,
    },
  });
  const attempt = await prisma.paymentAttempt.create({
    data: {
      donationId: donation.id,
      provider: "BACHS",
      environment,
      reference: `rp_${RUN}_att_${id}`,
      idempotencyKey: `rp_${RUN}_idem_${id}`,
      method: donation.method!,
      expectedAmountMinor: amountMinor,
      currency,
      status: "CHECKOUT_OPEN",
      providerCheckoutId: `rp_chk_${RUN}_${id}`,
      statusTokenHash: `rp_${RUN}_${id}`,
    },
  });
  return { donation, attempt };
}

async function succeed(attempt: { reference: string; environment: "LIVE" | "SANDBOX"; expectedAmountMinor: bigint; currency: string }, paymentId: string) {
  return applyAttemptOutcome(
    { environment: attempt.environment, reference: attempt.reference },
    {
      kind: "succeeded",
      providerStatus: "succeeded",
      providerPaymentId: paymentId,
      received: { amountMinor: attempt.expectedAmountMinor, currency: attempt.currency },
    }
  );
}

describe.skipIf(!hasTestDatabase)("donation reporting (real database)", { timeout: 60_000 }, () => {
  beforeAll(async () => {
    const admin = await prisma.user.create({
      data: { email: `report_admin_${RUN}@example.test`, name: "Report Admin", role: "ADMIN" },
    });
    adminId = admin.id;

    // ₦10,000 live card gift, reported twice by the provider (duplicate event).
    const naira = await cardDonation("NGN", 1_000_000n, "LIVE");
    expect(await succeed(naira.attempt, `pay_${RUN}_ngn`)).toBe("confirmed");
    expect(await succeed(naira.attempt, `pay_${RUN}_ngn`)).toBe("already_confirmed");

    // $50 live card gift.
    const dollars = await cardDonation("USD", 5_000n, "LIVE");
    expect(await succeed(dollars.attempt, `pay_${RUN}_usd`)).toBe("confirmed");

    // Sandbox payment: completes, but is never a confirmed gift.
    const sandbox = await cardDonation("NGN", 2_500_000n, "SANDBOX");
    expect(await succeed(sandbox.attempt, `pay_${RUN}_sbx`)).toBe("confirmed");

    // Reconciliation stamps confirmedAt with "now"; move the fixture onto its day.
    await prisma.donation.updateMany({
      where: { paymentReference: { startsWith: `rp_${RUN}_` } },
      data: { confirmedAt: AT },
    });

    // Unverified bank transfer notice: a claim, not a donation.
    await prisma.transferNotification.create({
      data: { amountMinor: 3_000_000n, currency: "NGN", transferDate: AT, senderName: "Report Tester", email: `report_${RUN}@example.com`, createdAt: AT },
    });

    // Legacy completed row without an exact amount or confirmation date.
    await prisma.donation.create({
      data: {
        donorEmail: `report_${RUN}@example.com`,
        amount: 7000,
        currency: "NGN",
        paymentReference: `rp_${RUN}_legacy`,
        provider: "PAYSTACK",
        status: "COMPLETED",
        createdAt: AT,
      },
    });

    // Pending checkouts so the list needs a second page.
    await prisma.donation.createMany({
      data: Array.from({ length: EXTRA_PENDING }, (_, index) => ({
        donorEmail: `report_${RUN}@example.com`,
        amount: 100,
        amountMinor: 10_000n,
        currency: "NGN",
        paymentReference: `rp_${RUN}_pending_${index}`,
        provider: "BACHS" as const,
        createdAt: AT,
      })),
    });
  });

  afterAll(async () => {
    const donations = await prisma.donation.findMany({ where: { paymentReference: { startsWith: `rp_${RUN}_` } }, select: { id: true } });
    const ids = donations.map((d) => d.id);
    await prisma.receiptDelivery.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.paymentAttempt.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.donation.deleteMany({ where: { id: { in: ids } } });
    await prisma.transferNotification.deleteMany({ where: { email: `report_${RUN}@example.com` } });
    await prisma.adminAuditEvent.deleteMany({ where: { actorId: adminId } });
    await prisma.user.deleteMany({ where: { id: adminId } });
    await prisma.$disconnect();
  });

  it("counts two confirmed gifts with separate currency totals", async () => {
    const totals = await summarizeConfirmedGifts(buildDonationWhere(FILTER));
    expect(totals).toEqual([
      { currency: "NGN", count: 1, amountMinor: 1_000_000n },
      { currency: "USD", count: 1, amountMinor: 5_000n },
    ]);
  });

  it("keeps the legacy row visible but counts it separately", async () => {
    expect(await countNeedsReconciliation(buildDonationWhere(FILTER))).toBe(1);
  });

  it("paginates 25 records into a full first page and a second page of 5", async () => {
    const first = await listDonations(FILTER, 1);
    const second = await listDonations(FILTER, 2);
    expect(first.total).toBe(25);
    expect(first.pageCount).toBe(2);
    expect(first.rows).toHaveLength(20);
    expect(second.rows).toHaveLength(5);
    const ids = new Set([...first.rows, ...second.rows].map((row) => row.id));
    expect(ids.size).toBe(25);
  });

  it("exports the same records, and its counted rows add up to the totals", async () => {
    const rows = await exportDonations(FILTER);
    expect(rows).toHaveLength(25);
    const counted = rows.filter((row) => classifyDonation(row) === "confirmed");
    expect(counted.map((row) => [row.currency, row.amountMinor])).toEqual(
      expect.arrayContaining([
        ["NGN", 1_000_000n],
        ["USD", 5_000n],
      ])
    );
    expect(counted).toHaveLength(2);
    expect(rows.filter((row) => classifyDonation(row) === "sandbox")).toHaveLength(1);
  });

  it("serves the second page and per-currency totals from the admin list API", async () => {
    mockSession({ user: { id: adminId, email: "a@example.test", name: "Report Admin", role: "ADMIN" }, expires: "2099-01-01T00:00:00.000Z" });
    const response = await listRoute(createRouteRequest(`/api/donations/list?from=${DAY}&to=${DAY}&page=2`));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toHaveLength(5);
    expect(body.meta).toMatchObject({ total: 25, page: 2, pageSize: 20, pageCount: 2, needsReconciliation: 1 });
    expect(body.meta.confirmedTotals).toEqual([
      { currency: "NGN", count: 1, amountMinor: "1000000", amount: "10000.00", formatted: "₦10,000.00" },
      { currency: "USD", count: 1, amountMinor: "5000", amount: "50.00", formatted: "$50.00" },
    ]);
    expect(body.meta).not.toHaveProperty("total_raised");
  });

  it("exports CSV with exact amounts per currency and audits the export", async () => {
    mockSession({ user: { id: adminId, email: "a@example.test", name: "Report Admin", role: "ADMIN" }, expires: "2099-01-01T00:00:00.000Z" });
    const response = await exportRoute(createRouteRequest(`/api/donations/export?from=${DAY}&to=${DAY}`));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-export-count")).toBe("25");
    const lines = (await response.text()).trim().split("\n");
    expect(lines).toHaveLength(26);
    expect(lines[0]).toContain("Counted as confirmed gift");
    expect(lines.some((line) => line.includes('"10000.00","NGN","Yes","COMPLETED","Counted"'))).toBe(true);
    expect(lines.some((line) => line.includes('"50.00","USD","Yes","COMPLETED","Counted"'))).toBe(true);
    expect(lines.some((line) => line.includes("Sandbox, not counted"))).toBe(true);
    expect(lines.some((line) => line.includes("Needs reconciliation"))).toBe(true);

    const audit = await prisma.adminAuditEvent.findFirstOrThrow({ where: { actorId: adminId, action: "donation.export" } });
    expect(audit.details).toMatchObject({ format: "csv", count: 25, filters: { from: DAY, to: DAY } });
  });
});
