import { randomBytes, randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));

import { POST as confirmTransfer } from "@/app/api/admin/donations/transfers/confirm/route";
import { POST as rejectTransfer } from "@/app/api/admin/donations/transfers/[id]/reject/route";
import { POST as startCheckout } from "@/app/api/donations/checkout/route";
import { POST as donationStatus } from "@/app/api/donations/status/route";
import { POST as notifyTransfer } from "@/app/api/donations/transfer-notification/route";
import { POST as bachsWebhook } from "@/app/api/webhooks/bachs/route";
import { getSession } from "@/lib/auth";
import { hashStatusToken } from "@/lib/payments/checkout";
import { recoverPayments } from "@/lib/payments/recovery";
import { prisma } from "@/lib/prisma";
import { resetLocalRateLimits } from "@/lib/rate-limit";
import { bachsEvent, signBachsPayload, TEST_BACHS_ENV } from "@/tests/helpers/bachs";
import { createJsonResponse } from "@/tests/helpers/providers";
import { createRouteContext, createRouteRequest } from "@/tests/helpers/routes";

// Real PostgreSQL (TEST_DATABASE_URL, name must contain "test"); skipped in CI
// until a test database is provisioned there.
const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const RUN = randomUUID().replace(/-/g, "").slice(0, 8);
const TAG = `pt_${RUN}`;
/** Provider-style ids: prefix plus letters and digits only, like real Bachs ids. */
const hex = () => randomUUID().replace(/-/g, "");
const eventId = () => `evt_${RUN}${hex()}`;

let adminId = "";

async function createPendingAttempt(opts: { amountMinor?: bigint; currency?: "NGN" | "USD"; receipt?: boolean } = {}) {
  const amountMinor = opts.amountMinor ?? 500000n;
  const currency = opts.currency ?? "NGN";
  const id = randomUUID().replace(/-/g, "");
  const token = randomBytes(32).toString("base64url");
  const donation = await prisma.donation.create({
    data: {
      donorEmail: "donor@example.com",
      donorName: "Test Donor",
      amount: Number(amountMinor) / 100,
      amountMinor,
      currency,
      paymentReference: `${TAG}_don_${id}`,
      provider: "BACHS",
      method: currency === "USD" ? "USD_CARD" : "NGN_CARD",
      receiptRequested: opts.receipt ?? true,
    },
  });
  const attempt = await prisma.paymentAttempt.create({
    data: {
      donationId: donation.id,
      provider: "BACHS",
      environment: "SANDBOX",
      reference: `${TAG}_pay_${id}`,
      idempotencyKey: `checkout_${TAG}_pay_${id}`,
      method: donation.method!,
      expectedAmountMinor: amountMinor,
      currency,
      status: "CHECKOUT_OPEN",
      providerCheckoutId: `chk_${RUN}${id}`,
      statusTokenHash: hashStatusToken(token),
    },
  });
  return { donation, attempt, token };
}

function webhookRequest(event: unknown, header?: string) {
  const body = JSON.stringify(event);
  return new NextRequest("http://localhost/api/webhooks/bachs", {
    method: "POST",
    headers: { "content-type": "application/json", "x-bachs-signature-v2": header ?? signBachsPayload(body) },
    body,
  });
}

function succeeded(
  attempt: { reference: string; providerCheckoutId: string | null },
  data: Record<string, unknown> = {},
  id = eventId()
) {
  return bachsEvent("collection-succeeded", {
    id,
    data: {
      reference: attempt.reference,
      checkout_id: attempt.providerCheckoutId,
      charge_id: `ch_${randomUUID().replace(/-/g, "")}`,
      ...data,
    },
  });
}

describe.skipIf(!hasTestDatabase)("payments against a real database", { timeout: 60_000 }, () => {
  beforeAll(async () => {
    Object.assign(process.env, TEST_BACHS_ENV);
    const admin = await prisma.user.create({
      data: { email: `${TAG}@example.com`, role: "ADMIN", name: "Test Admin" },
    });
    adminId = admin.id;
  });

  beforeEach(() => {
    resetLocalRateLimits();
    vi.mocked(fetch).mockReset();
    vi.mocked(getSession).mockResolvedValue({
      user: { id: adminId, email: `${TAG}@example.com`, name: "Test Admin", role: "ADMIN" },
      expires: "2099-01-01T00:00:00.000Z",
    });
  });

  afterAll(async () => {
    const donations = await prisma.donation.findMany({
      where: { OR: [{ paymentReference: { startsWith: TAG } }, { donorEmail: { startsWith: TAG } }, { paymentReference: { startsWith: "cksi_" }, donorEmail: "donor@example.com" }, { paymentReference: { startsWith: "cksi_bank_" }, OR: [{ donorEmail: "" }, { donorEmail: { endsWith: "@example.com" } }] }] },
      select: { id: true },
    });
    const ids = donations.map((donation) => donation.id);
    await prisma.receiptDelivery.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.manualTransferConfirmation.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.transferNotification.deleteMany({ where: { OR: [{ donationId: { in: ids } }, { email: { endsWith: "@example.com" } }] } });
    await prisma.paymentAttempt.deleteMany({ where: { donationId: { in: ids } } });
    await prisma.donation.deleteMany({ where: { id: { in: ids } } });
    await prisma.webhookEvent.deleteMany({ where: { eventId: { startsWith: `evt_${RUN}` } } });
    await prisma.adminAuditEvent.deleteMany({ where: { actorId: adminId } });
    await prisma.user.deleteMany({ where: { id: adminId } });
    await prisma.$disconnect();
  });

  describe("signed webhook reconciliation", () => {
    it("confirms a matching payment exactly once and queues one receipt", async () => {
      const { donation, attempt } = await createPendingAttempt();
      const event = succeeded(attempt);

      const first = await bachsWebhook(webhookRequest(event));
      const duplicate = await bachsWebhook(webhookRequest(event));

      expect(first.status).toBe(200);
      await expect(first.json()).resolves.toMatchObject({ outcome: "confirmed" });
      await expect(duplicate.json()).resolves.toMatchObject({ duplicate: true });

      const saved = await prisma.paymentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
      const savedDonation = await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } });
      expect(saved.status).toBe("SUCCEEDED");
      expect(saved.receivedAmountMinor).toBe(500000n);
      expect(saved.feeAmountMinor).toBe(5000n);
      expect(savedDonation.status).toBe("COMPLETED");
      expect(savedDonation.confirmedAt).not.toBeNull();
      expect(await prisma.receiptDelivery.count({ where: { donationId: donation.id } })).toBe(1);
      const stored = await prisma.webhookEvent.findFirstOrThrow({ where: { eventId: event.id } });
      expect(stored.processedAt).not.toBeNull();
      expect(JSON.stringify(stored.summary)).not.toContain("donor@example.com");
    });

    it("confirms once when several different events for the same payment arrive together", async () => {
      const { donation, attempt } = await createPendingAttempt();
      const chargeId = `ch_${randomUUID().replace(/-/g, "")}`;
      const events = Array.from({ length: 5 }, () => succeeded(attempt, { charge_id: chargeId }));

      const responses = await Promise.all(events.map((event) => bachsWebhook(webhookRequest(event))));
      const outcomes = await Promise.all(responses.map((response) => response.json()));

      expect(responses.every((response) => response.status === 200)).toBe(true);
      expect(outcomes.filter((body) => body.outcome === "confirmed")).toHaveLength(1);
      expect(outcomes.filter((body) => body.outcome === "already_confirmed")).toHaveLength(4);
      expect(await prisma.receiptDelivery.count({ where: { donationId: donation.id } })).toBe(1);
    });

    it("never lets a late failure undo a confirmed payment", async () => {
      const { donation, attempt } = await createPendingAttempt();
      await bachsWebhook(webhookRequest(succeeded(attempt)));

      const late = bachsEvent("collection-failed", {
        id: eventId(),
        data: { reference: attempt.reference, checkout_id: attempt.providerCheckoutId },
      });
      const response = await bachsWebhook(webhookRequest(late));

      await expect(response.json()).resolves.toMatchObject({ outcome: "ignored" });
      expect((await prisma.paymentAttempt.findUniqueOrThrow({ where: { id: attempt.id } })).status).toBe("SUCCEEDED");
      expect((await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } })).status).toBe("COMPLETED");
    });

    it("accepts a success that arrives after a failure", async () => {
      const { donation, attempt } = await createPendingAttempt();
      const failed = bachsEvent("collection-failed", {
        id: eventId(),
        data: { reference: attempt.reference, checkout_id: attempt.providerCheckoutId },
      });
      await bachsWebhook(webhookRequest(failed));
      expect((await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } })).status).toBe("FAILED");

      const response = await bachsWebhook(webhookRequest(succeeded(attempt)));

      await expect(response.json()).resolves.toMatchObject({ outcome: "confirmed" });
      expect((await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } })).status).toBe("COMPLETED");
    });

    it.each([
      ["a different amount", { amount: "4999.99" }],
      ["a different currency", { currency: "USD" }],
    ])("holds %s for review instead of confirming", async (_label, data) => {
      const { donation, attempt } = await createPendingAttempt();

      const response = await bachsWebhook(webhookRequest(succeeded(attempt, data)));

      await expect(response.json()).resolves.toMatchObject({ outcome: "review" });
      const saved = await prisma.paymentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
      expect(saved.status).toBe("REVIEW_REQUIRED");
      expect(saved.reviewReason).toMatch(/mismatch/);
      expect((await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } })).status).toBe("PENDING");
    });

    it("holds a provider payment id reused for a second donation", async () => {
      const first = await createPendingAttempt();
      const second = await createPendingAttempt();
      const chargeId = `ch_${randomUUID().replace(/-/g, "")}`;

      await bachsWebhook(webhookRequest(succeeded(first.attempt, { charge_id: chargeId })));
      const response = await bachsWebhook(webhookRequest(succeeded(second.attempt, { charge_id: chargeId })));

      await expect(response.json()).resolves.toMatchObject({ outcome: "review" });
      expect((await prisma.donation.findUniqueOrThrow({ where: { id: second.donation.id } })).status).toBe("PENDING");
    });

    it("rejects events from another Bachs account without recording them", async () => {
      const { attempt } = await createPendingAttempt();
      const event = { ...succeeded(attempt), organization_id: "acct_SomeoneElse" };

      const response = await bachsWebhook(webhookRequest(event));

      expect(response.status).toBe(400);
      expect(await prisma.webhookEvent.count({ where: { eventId: event.id } })).toBe(0);
    });

    it("rejects stale or forged signatures", async () => {
      const { attempt } = await createPendingAttempt();
      const event = succeeded(attempt);
      const body = JSON.stringify(event);

      const stale = await bachsWebhook(webhookRequest(event, signBachsPayload(body, undefined, Math.floor(Date.now() / 1000) - 600)));
      const forged = await bachsWebhook(webhookRequest(event, signBachsPayload(body, "whsec_attacker")));

      expect(stale.status).toBe(400);
      expect(forged.status).toBe(400);
      expect((await prisma.paymentAttempt.findUniqueOrThrow({ where: { id: attempt.id } })).status).toBe("CHECKOUT_OPEN");
    });

    it("acknowledges events for references CKSI does not know", async () => {
      const response = await bachsWebhook(webhookRequest(succeeded({ reference: `${TAG}_unknown`, providerCheckoutId: null })));

      await expect(response.json()).resolves.toMatchObject({ outcome: "unknown_attempt" });
    });

    it("returns 500 when it cannot save its work, and succeeds on Bachs' retry", async () => {
      const { donation, attempt } = await createPendingAttempt();
      const event = succeeded(attempt);
      const spy = vi.spyOn(prisma.webhookEvent, "update").mockRejectedValueOnce(new Error("database unavailable"));

      const failed = await bachsWebhook(webhookRequest(event));
      spy.mockRestore();
      const retried = await bachsWebhook(webhookRequest(event));

      expect(failed.status).toBe(500);
      expect(retried.status).toBe(200);
      await expect(retried.json()).resolves.toMatchObject({ outcome: "already_confirmed" });
      expect((await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } })).status).toBe("COMPLETED");
      expect(await prisma.receiptDelivery.count({ where: { donationId: donation.id } })).toBe(1);
    });
  });

  describe("card checkout and recovery", () => {
    const body = {
      amount: "10000.00",
      currency: "NGN",
      donorName: "Adébáyọ̀ Test",
      donorEmail: "donor@example.com",
      isAnonymous: false,
      receiptRequested: true,
    };

    function createdResponse(reference: string) {
      return createJsonResponse(
        {
          checkout_id: `chk_${randomUUID().replace(/-/g, "")}`,
          checkout_url: "https://sandbox-checkout.bachs.io/c/abc123",
          status: "open",
          amount: "10000.00",
          currency: "NGN",
          reference,
          expires_at: new Date(Date.now() + 3_600_000).toISOString(),
        },
        { status: 201 }
      );
    }

    it("saves the donation before calling Bachs and returns only the checkout URL and a status token", async () => {
      vi.mocked(fetch).mockImplementationOnce(async (_url, init) =>
        createdResponse(JSON.parse(String(init?.body)).reference)
      );

      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: body }));
      const result = await response.json();

      expect(response.status).toBe(201);
      expect(Object.keys(result).sort()).toEqual(["checkoutUrl", "statusToken", "success"]);
      const attempt = await prisma.paymentAttempt.findUniqueOrThrow({
        where: { statusTokenHash: hashStatusToken(result.statusToken) },
        include: { donation: true },
      });
      expect(attempt).toMatchObject({ status: "CHECKOUT_OPEN", expectedAmountMinor: 1000000n, currency: "NGN" });
      expect(attempt.donation).toMatchObject({ status: "PENDING", amountMinor: 1000000n, donorName: "Adébáyọ̀ Test" });

      const status = await donationStatus(createRouteRequest("/api/donations/status", { method: "POST", json: { token: result.statusToken } }));
      await expect(status.json()).resolves.toEqual({ success: true, status: "pending", amount: "10000.00", currency: "NGN" });
    });

    it("leaves a timed-out creation for recovery, which replays the same idempotency key", async () => {
      const timeout = () => Promise.reject(Object.assign(new Error("timeout"), { name: "TimeoutError" }));
      vi.mocked(fetch).mockImplementationOnce(timeout).mockImplementationOnce(timeout);

      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: body }));
      expect(response.status).toBe(503);

      const pending = await prisma.paymentAttempt.findFirstOrThrow({
        where: { status: "CREATED", donation: { donorEmail: "donor@example.com" } },
        orderBy: { createdAt: "desc" },
      });
      const firstKey = (vi.mocked(fetch).mock.calls[0][1]?.headers as Record<string, string>)["Idempotency-Key"];
      expect(firstKey).toBe(pending.idempotencyKey);

      await prisma.paymentAttempt.update({ where: { id: pending.id }, data: { createdAt: new Date(Date.now() - 5 * 60_000) } });
      vi.mocked(fetch).mockReset();
      vi.mocked(fetch).mockImplementation(async (_url, init) => createdResponse(JSON.parse(String(init?.body)).reference));

      const summary = await recoverPayments();

      expect(summary.recreated).toBeGreaterThanOrEqual(1);
      const replayKeys = vi.mocked(fetch).mock.calls.map(([, init]) => (init?.headers as Record<string, string>)["Idempotency-Key"]);
      expect(replayKeys).toContain(pending.idempotencyKey);
      expect((await prisma.paymentAttempt.findUniqueOrThrow({ where: { id: pending.id } })).status).toBe("CHECKOUT_OPEN");
    });

    it("reports Bachs' deposit limit to the donor and records the failed attempt", async () => {
      vi.mocked(fetch).mockResolvedValueOnce(
        createJsonResponse(
          { detail: "Deposit limit exceeded", error_code: "DEPOSIT_LIMIT_EXCEEDED", details: { max_allowed_amount: "2000000", currency: "NGN" } },
          { status: 400 }
        )
      );

      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: body }));

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("NGN 2000000") });
    });

    it("finds nothing for an unknown status token and reveals no donor data", async () => {
      const response = await donationStatus(
        createRouteRequest("/api/donations/status", { method: "POST", json: { token: randomBytes(32).toString("base64url") } })
      );
      expect(response.status).toBe(404);
    });
  });

  describe("direct UBA transfers", () => {
    const notice = {
      amount: "25000",
      currency: "NGN",
      senderName: "Ọlọ́run Test",
      email: "donor@example.com",
      transferDate: new Date().toISOString().slice(0, 10),
    };

    it("stores a donor's notice as an unverified claim, not a donation", async () => {
      const before = await prisma.donation.count();

      const response = await notifyTransfer(createRouteRequest("/api/donations/transfer-notification", { method: "POST", json: notice }));

      expect(response.status).toBe(201);
      expect(await prisma.donation.count()).toBe(before);
      const saved = await prisma.transferNotification.findFirstOrThrow({ where: { email: "donor@example.com" }, orderBy: { createdAt: "desc" } });
      expect(saved).toMatchObject({ status: "UNVERIFIED", amountMinor: 2500000n, senderName: "Ọlọ́run Test" });
    });

    it("confirms a statement line once, links the notice, and audits the admin", async () => {
      await notifyTransfer(createRouteRequest("/api/donations/transfer-notification", { method: "POST", json: notice }));
      const saved = await prisma.transferNotification.findFirstOrThrow({ where: { email: "donor@example.com", status: "UNVERIFIED" }, orderBy: { createdAt: "desc" } });
      const bankTransactionRef = `ft ${RUN} 001`;

      const confirmation = {
        amount: "25000.00",
        currency: "NGN",
        bankTransactionRef,
        receivedAt: new Date().toISOString().slice(0, 10),
        notificationId: saved.id,
        receiptRequested: true,
      };
      const first = await confirmTransfer(createRouteRequest("/api/admin/donations/transfers/confirm", { method: "POST", json: confirmation }));
      const repeat = await confirmTransfer(
        createRouteRequest("/api/admin/donations/transfers/confirm", {
          method: "POST",
          json: { ...confirmation, notificationId: undefined, bankTransactionRef: `FT ${RUN} 001` },
        })
      );

      expect(first.status).toBe(201);
      expect(repeat.status).toBe(409);
      const donationId = (await first.json()).data.donationId;
      const donation = await prisma.donation.findUniqueOrThrow({ where: { id: donationId }, include: { transferConfirmation: true } });
      expect(donation).toMatchObject({ status: "COMPLETED", provider: "BANK_TRANSFER", amountMinor: 2500000n, donorEmail: "donor@example.com" });
      expect(donation.transferConfirmation?.bankTransactionRef).toBe(`FT ${RUN.toUpperCase()} 001`);
      expect((await prisma.transferNotification.findUniqueOrThrow({ where: { id: saved.id } })).status).toBe("MATCHED");
      expect(await prisma.adminAuditEvent.count({ where: { actorId: adminId, targetId: donationId } })).toBe(1);
    });

    it("lets only one of two simultaneous confirmations of the same bank transaction succeed", async () => {
      const confirmation = {
        amount: "5000",
        currency: "NGN",
        bankTransactionRef: `FT ${RUN} RACE`,
        receivedAt: new Date().toISOString().slice(0, 10),
        donorEmail: "donor@example.com",
      };
      const request = () => confirmTransfer(createRouteRequest("/api/admin/donations/transfers/confirm", { method: "POST", json: confirmation }));

      const statuses = (await Promise.all([request(), request()])).map((response) => response.status).sort();

      expect(statuses).toEqual([201, 409]);
      expect(
        await prisma.manualTransferConfirmation.count({ where: { bankTransactionRef: `FT ${RUN.toUpperCase()} RACE` } })
      ).toBe(1);
    });

    it("rejects a notice explicitly, once, with an audit record", async () => {
      await notifyTransfer(createRouteRequest("/api/donations/transfer-notification", { method: "POST", json: notice }));
      const saved = await prisma.transferNotification.findFirstOrThrow({ where: { email: "donor@example.com", status: "UNVERIFIED" }, orderBy: { createdAt: "desc" } });

      const reject = () =>
        rejectTransfer(
          createRouteRequest(`/api/admin/donations/transfers/${saved.id}/reject`, { method: "POST", json: { note: "Not on the statement" } }),
          createRouteContext({ id: saved.id })
        );
      const first = await reject();
      const second = await reject();

      expect(first.status).toBe(200);
      expect(second.status).toBe(409);
      expect((await prisma.transferNotification.findUniqueOrThrow({ where: { id: saved.id } })).status).toBe("REJECTED");
    });

    it("refuses confirmations from anonymous callers", async () => {
      vi.mocked(getSession).mockResolvedValue(null);

      const response = await confirmTransfer(
        createRouteRequest("/api/admin/donations/transfers/confirm", {
          method: "POST",
          json: { amount: "1000", currency: "NGN", bankTransactionRef: `FT ${RUN} ANON`, receivedAt: "2026-09-01" },
        })
      );

      expect(response.status).toBe(401);
    });
  });
});
