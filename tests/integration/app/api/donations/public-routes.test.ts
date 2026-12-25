import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  paymentAttempt: { findUnique: vi.fn() },
  transferNotification: { create: vi.fn() },
  webhookEvent: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { POST as startCheckout } from "@/app/api/donations/checkout/route";
import { POST as donationStatus } from "@/app/api/donations/status/route";
import { POST as notifyTransfer } from "@/app/api/donations/transfer-notification/route";
import { POST as bachsWebhook } from "@/app/api/webhooks/bachs/route";
import { RATE_LIMITS, resetLocalRateLimits } from "@/lib/rate-limit";
import { bachsEvent, signBachsPayload, TEST_BACHS_ENV } from "@/tests/helpers/bachs";
import { createRouteRequest } from "@/tests/helpers/routes";

const validCheckout = {
  amount: "10000",
  currency: "NGN",
  donorEmail: "donor@example.com",
};

function rawRequest(path: string, body: string, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost${path}`, { method: "POST", headers, body });
}

describe("public donation routes (input and configuration handling)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetLocalRateLimits();
    Object.assign(process.env, TEST_BACHS_ENV);
  });

  afterEach(() => {
    for (const key of Object.keys(TEST_BACHS_ENV)) delete process.env[key];
  });

  describe("POST /api/donations/checkout", () => {
    it.each([
      ["a missing email", { ...validCheckout, donorEmail: undefined }],
      ["an amount below ₦100", { ...validCheckout, amount: "99.99" }],
      ["an amount above the online maximum", { ...validCheckout, amount: "50000000.01" }],
      ["three decimal places", { ...validCheckout, amount: "100.005" }],
      ["a negative amount", { ...validCheckout, amount: "-100" }],
      ["a numeric amount instead of a string", { ...validCheckout, amount: 10000 }],
      ["an unsupported currency", { ...validCheckout, currency: "GHS" }],
      ["markup in the name", { ...validCheckout, donorName: "<script>alert(1)</script>" }],
    ])("rejects %s", async (_label, body) => {
      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: body }));
      expect(response.status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
    });

    it("rejects a malformed JSON body", async () => {
      const response = await startCheckout(rawRequest("/api/donations/checkout", "{not json"));
      expect(response.status).toBe(400);
    });

    it("reports card donations as unavailable when Bachs is not configured", async () => {
      delete process.env.BACHS_API_KEY;

      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: validCheckout }));

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toMatchObject({ code: "CARD_DONATIONS_UNAVAILABLE" });
    });

    it("keeps live card checkout off until approved", async () => {
      process.env.BACHS_API_KEY = "sk_live_not_yet_approved";

      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: validCheckout }));

      expect(response.status).toBe(503);
      expect(fetch).not.toHaveBeenCalled();
    });

    it("rate limits repeated checkout attempts", async () => {
      delete process.env.BACHS_API_KEY;
      for (let i = 0; i < RATE_LIMITS.donationCheckout.limit; i++) {
        await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: validCheckout }));
      }

      const response = await startCheckout(createRouteRequest("/api/donations/checkout", { method: "POST", json: validCheckout }));

      expect(response.status).toBe(429);
    });
  });

  describe("POST /api/donations/status", () => {
    it.each([
      ["no token", {}],
      ["a short token", { token: "abc" }],
      ["a token with forbidden characters", { token: "a".repeat(42) + "/" }],
    ])("returns 404 for %s without querying", async (_label, body) => {
      const response = await donationStatus(createRouteRequest("/api/donations/status", { method: "POST", json: body }));
      expect(response.status).toBe(404);
      expect(prismaMock.paymentAttempt.findUnique).not.toHaveBeenCalled();
    });

    it("returns only minimal status for a known token", async () => {
      prismaMock.paymentAttempt.findUnique.mockResolvedValue({
        id: "att_1",
        status: "SUCCEEDED",
        expectedAmountMinor: 1000000n,
        currency: "NGN",
        createdAt: new Date(),
        providerCheckoutId: "chk_1",
        environment: "SANDBOX",
      });

      const response = await donationStatus(
        createRouteRequest("/api/donations/status", { method: "POST", json: { token: "a".repeat(43) } })
      );

      await expect(response.json()).resolves.toEqual({ success: true, status: "confirmed", amount: "10000.00", currency: "NGN" });
    });

    it("rejects a malformed JSON body", async () => {
      const response = await donationStatus(rawRequest("/api/donations/status", "nope"));
      expect(response.status).toBe(400);
    });
  });

  describe("POST /api/donations/transfer-notification", () => {
    const notice = {
      amount: "25000",
      currency: "NGN",
      senderName: "Ada Obi",
      email: "donor@example.com",
      transferDate: new Date().toISOString().slice(0, 10),
    };

    it.each([
      ["a dollar transfer", { ...notice, currency: "USD" }],
      ["a date far in the past", { ...notice, transferDate: "2020-01-01" }],
      ["a date in the future", { ...notice, transferDate: "2999-01-01" }],
      ["an invalid date", { ...notice, transferDate: "2026-02-30x" }],
      ["no sender name", { ...notice, senderName: "" }],
    ])("rejects %s", async (_label, body) => {
      const response = await notifyTransfer(
        createRouteRequest("/api/donations/transfer-notification", { method: "POST", json: body })
      );
      expect(response.status).toBe(400);
      expect(prismaMock.transferNotification.create).not.toHaveBeenCalled();
    });

    it("returns 500 without claiming success if the notice cannot be saved", async () => {
      prismaMock.transferNotification.create.mockRejectedValue(new Error("db down"));

      const response = await notifyTransfer(
        createRouteRequest("/api/donations/transfer-notification", { method: "POST", json: notice })
      );

      expect(response.status).toBe(500);
    });
  });

  describe("POST /api/webhooks/bachs configuration and envelope checks", () => {
    const event = bachsEvent("collection-succeeded");

    it.each([
      ["no API key", "BACHS_API_KEY"],
      ["no webhook secret", "BACHS_WEBHOOK_SECRET"],
      ["no account id", "BACHS_ACCOUNT_ID"],
    ])("refuses to process with %s (500 so Bachs retries after the fix)", async (_label, variable) => {
      delete process.env[variable];
      const body = JSON.stringify(event);

      const response = await bachsWebhook(
        rawRequest("/api/webhooks/bachs", body, { "x-bachs-signature-v2": signBachsPayload(body) })
      );

      expect(response.status).toBe(500);
      expect(prismaMock.webhookEvent.create).not.toHaveBeenCalled();
    });

    it("rejects oversized payloads before verifying them", async () => {
      const response = await bachsWebhook(rawRequest("/api/webhooks/bachs", "x".repeat(300 * 1024)));
      expect(response.status).toBe(413);
    });

    it.each([
      ["invalid JSON", "{"],
      ["a missing event id", JSON.stringify({ ...event, id: undefined })],
      ["a malformed event id", JSON.stringify({ ...event, id: "evt_../../x" })],
    ])("rejects a correctly signed body with %s", async (_label, body) => {
      const response = await bachsWebhook(
        rawRequest("/api/webhooks/bachs", body, { "x-bachs-signature-v2": signBachsPayload(body) })
      );
      expect(response.status).toBe(400);
      expect(prismaMock.webhookEvent.create).not.toHaveBeenCalled();
    });

    it("acknowledges an event that was already processed without reprocessing it", async () => {
      prismaMock.webhookEvent.findUnique.mockResolvedValue({ id: "we_1", processedAt: new Date() });
      const body = JSON.stringify(event);

      const response = await bachsWebhook(
        rawRequest("/api/webhooks/bachs", body, { "x-bachs-signature-v2": signBachsPayload(body) })
      );

      await expect(response.json()).resolves.toEqual({ received: true, duplicate: true });
      expect(prismaMock.webhookEvent.create).not.toHaveBeenCalled();
    });

    it("treats a concurrent first delivery as a duplicate", async () => {
      const { Prisma } = await import("@prisma/client");
      prismaMock.webhookEvent.findUnique.mockResolvedValue(null);
      prismaMock.webhookEvent.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError("Unique constraint", { code: "P2002", clientVersion: "5.22.0" })
      );
      const body = JSON.stringify(event);

      const response = await bachsWebhook(
        rawRequest("/api/webhooks/bachs", body, { "x-bachs-signature-v2": signBachsPayload(body) })
      );

      await expect(response.json()).resolves.toEqual({ received: true, duplicate: true });
    });
  });
});
