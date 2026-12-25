import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  donation: {
    findUnique: vi.fn(),
    updateMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import { POST } from "@/app/api/webhooks/paystack/route";
import {
  createPaystackWebhookEvent,
  signPaystackWebhookPayload,
} from "@/tests/helpers/providers";

describe("POST /api/webhooks/paystack", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.PAYSTACK_SECRET_KEY = "paystack_test_secret";
  });

  it("accepts a signed mocked webhook payload", async () => {
    prismaMock.donation.findUnique.mockResolvedValue({
      id: "donation_123",
      paymentReference: "CKSI_ref_123",
      amount: 2500,
      currency: "NGN",
      status: "PENDING",
    });
    prismaMock.donation.updateMany.mockResolvedValue({ count: 1 });

    const payload = JSON.stringify(
      createPaystackWebhookEvent("charge.success", {
        reference: "CKSI_ref_123",
      })
    );

    const request = new NextRequest(
      "http://localhost/api/webhooks/paystack",
      {
        method: "POST",
        headers: {
          "x-paystack-signature": signPaystackWebhookPayload(
            payload,
            "paystack_test_secret"
          ),
        },
        body: payload,
      }
    );

    const response = await POST(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "success" });
    expect(prismaMock.donation.findUnique).toHaveBeenCalledWith({
      where: { paymentReference: "CKSI_ref_123" },
    });
    expect(prismaMock.donation.updateMany).toHaveBeenCalledWith({
      where: { id: "donation_123", status: { in: ["PENDING", "FAILED"] } },
      data: {
        status: "COMPLETED",
        paystackReference: "CKSI_ref_123",
      },
    });
  });

  it("rejects invalid mocked webhook signatures", async () => {
    const payload = JSON.stringify(createPaystackWebhookEvent());
    const request = new NextRequest(
      "http://localhost/api/webhooks/paystack",
      {
        method: "POST",
        headers: {
          "x-paystack-signature": "invalid-signature",
        },
        body: payload,
      }
    );

    const response = await POST(request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid signature",
    });
    expect(prismaMock.donation.updateMany).not.toHaveBeenCalled();
  });

  describe("legacy hardening (SEC-06)", () => {
    const pendingDonation = {
      id: "donation_123",
      paymentReference: "CKSI_ref_123",
      amount: 2500,
      currency: "NGN",
      status: "PENDING",
    };

    function signedRequest(event: unknown, signature?: string) {
      const payload = JSON.stringify(event);
      return new NextRequest("http://localhost/api/webhooks/paystack", {
        method: "POST",
        headers: {
          "x-paystack-signature":
            signature ?? signPaystackWebhookPayload(payload, "paystack_test_secret"),
        },
        body: payload,
      });
    }

    it.each([
      ["a different amount", { amount: 100 }],
      ["a different currency", { currency: "USD" }],
      ["a missing amount", { amount: undefined }],
    ])("does not complete a donation for %s", async (_label, overrides) => {
      prismaMock.donation.findUnique.mockResolvedValue(pendingDonation);

      const response = await POST(
        signedRequest(createPaystackWebhookEvent("charge.success", overrides))
      );

      expect(response.status).toBe(200);
      expect(prismaMock.donation.updateMany).not.toHaveBeenCalled();
    });

    it("only lets a failure event move a PENDING donation", async () => {
      prismaMock.donation.findUnique.mockResolvedValue({
        ...pendingDonation,
        status: "COMPLETED",
      });
      prismaMock.donation.updateMany.mockResolvedValue({ count: 0 });

      const response = await POST(
        signedRequest(createPaystackWebhookEvent("charge.failed"))
      );

      expect(response.status).toBe(200);
      expect(prismaMock.donation.updateMany).toHaveBeenCalledWith({
        where: { id: "donation_123", status: { in: ["PENDING"] } },
        data: { status: "FAILED", paystackReference: "CKSI_ref_123" },
      });
    });

    it("acknowledges a duplicate success delivery without error", async () => {
      prismaMock.donation.findUnique.mockResolvedValue(pendingDonation);
      prismaMock.donation.updateMany.mockResolvedValue({ count: 0 });

      const response = await POST(
        signedRequest(createPaystackWebhookEvent("charge.success"))
      );

      expect(response.status).toBe(200);
    });

    it("returns 500 so Paystack retries when the database write fails", async () => {
      prismaMock.donation.findUnique.mockResolvedValue(pendingDonation);
      prismaMock.donation.updateMany.mockRejectedValue(new Error("db down"));

      const response = await POST(
        signedRequest(createPaystackWebhookEvent("charge.success"))
      );

      expect(response.status).toBe(500);
    });

    it("acknowledges an unknown reference without writing", async () => {
      prismaMock.donation.findUnique.mockResolvedValue(null);

      const response = await POST(
        signedRequest(createPaystackWebhookEvent("charge.success"))
      );

      expect(response.status).toBe(200);
      expect(prismaMock.donation.updateMany).not.toHaveBeenCalled();
    });

    it("acknowledges subscription and invoice events without writing", async () => {
      const response = await POST(
        signedRequest(createPaystackWebhookEvent("invoice.payment_success"))
      );

      expect(response.status).toBe(200);
      expect(prismaMock.donation.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.donation.updateMany).not.toHaveBeenCalled();
    });

    it("ignores a signed event with no usable reference", async () => {
      const response = await POST(
        signedRequest(createPaystackWebhookEvent("charge.success", { reference: 42 }))
      );

      expect(response.status).toBe(200);
      expect(prismaMock.donation.findUnique).not.toHaveBeenCalled();
    });

    it.each([
      ["a missing signature", ""],
      ["a non-hex signature", "z".repeat(128)],
      ["a truncated signature", "a".repeat(64)],
      ["a signature from another secret", undefined],
    ])("rejects %s", async (label, signature) => {
      const event = createPaystackWebhookEvent("charge.success");
      const payload = JSON.stringify(event);
      const request = new NextRequest("http://localhost/api/webhooks/paystack", {
        method: "POST",
        headers: {
          "x-paystack-signature":
            signature ?? signPaystackWebhookPayload(payload, "some_other_secret"),
        },
        body: payload,
      });

      const response = await POST(request);

      expect(response.status, label).toBe(400);
      expect(prismaMock.donation.findUnique).not.toHaveBeenCalled();
    });
  });
});
