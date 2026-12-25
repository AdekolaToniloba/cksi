import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BachsApiError, createCheckoutSession, getCheckoutSession } from "@/lib/payments/bachs/client";
import { getBachsConfig } from "@/lib/payments/bachs/config";
import { createJsonResponse } from "@/tests/helpers/providers";

const config = getBachsConfig({ BACHS_API_KEY: "sk_sandbox_unit" });
const created = JSON.parse(
  readFileSync(path.join(process.cwd(), "tests/fixtures/bachs/checkout-session.create.json"), "utf8")
);
const fetched = JSON.parse(
  readFileSync(path.join(process.cwd(), "tests/fixtures/bachs/checkout-session.get.json"), "utf8")
);

const request = {
  reference: "cksi_pay_1",
  idempotencyKey: "checkout_cksi_pay_1",
  currency: "NGN" as const,
  amount: "10000.00",
  paymentMethodTypes: ["NGN_CARD" as const],
  customer: { email: "donor@example.com", name: "Donor" },
  metadata: { donation_id: "don_1" },
  successUrl: "https://cksi.example.com/donate/success",
  cancelUrl: "https://cksi.example.com/donate",
  expiresInMinutes: 60,
};

describe("Bachs client", () => {
  beforeEach(() => {
    vi.mocked(fetch).mockReset();
  });

  it("creates a checkout with the secret key, idempotency key and server-set amount", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(createJsonResponse(created, { status: 201 }));

    const result = await createCheckoutSession(config, request);

    expect(result.checkout_id).toBe(created.checkout_id);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("https://sandbox-api.bachs.io/v1/checkout-sessions");
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk_sandbox_unit");
    expect(headers["Idempotency-Key"]).toBe("checkout_cksi_pay_1");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      pricing: { currency: "NGN", amount: "10000.00" },
      billing_currency: "NGN",
      payment_method_types: ["NGN_CARD"],
      reference: "cksi_pay_1",
    });
  });

  it("refuses a checkout URL outside the Bachs checkout origin", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      createJsonResponse({ ...created, checkout_url: "https://evil.example.com/pay" }, { status: 201 })
    );

    await expect(createCheckoutSession(config, request)).rejects.toMatchObject({
      errorCode: "UNEXPECTED_CHECKOUT_ORIGIN",
    });
  });

  it("surfaces Bachs errors as non-retryable 4xx", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      createJsonResponse(
        { detail: "Duplicate reference 'cksi_pay_1'", error_code: "BAD_REQUEST" },
        { status: 400 }
      )
    );

    const error = await createCheckoutSession(config, request).catch((caught) => caught);
    expect(error).toBeInstanceOf(BachsApiError);
    expect(error).toMatchObject({ status: 400, errorCode: "BAD_REQUEST", isRetryable: false });
  });

  it.each([
    ["a 500", () => Promise.resolve(createJsonResponse({ detail: "boom" }, { status: 500 }))],
    ["a 429", () => Promise.resolve(createJsonResponse({ detail: "slow down" }, { status: 429 }))],
    ["a timeout", () => Promise.reject(Object.assign(new Error("timeout"), { name: "TimeoutError" }))],
  ])("treats %s as retryable (outcome unknown)", async (_label, respond) => {
    vi.mocked(fetch).mockImplementationOnce(respond);

    await expect(createCheckoutSession(config, request)).rejects.toMatchObject({ isRetryable: true });
  });

  it("rejects a malformed success response", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(createJsonResponse({ unexpected: true }, { status: 201 }));

    await expect(createCheckoutSession(config, request)).rejects.toMatchObject({ errorCode: "MALFORMED_RESPONSE" });
  });

  it("reads a checkout session using the captured contract", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(createJsonResponse(fetched));

    const session = await getCheckoutSession(config, fetched.checkout_id);

    expect(session.charge?.status).toBe("created");
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe(
      `https://sandbox-api.bachs.io/v1/checkout-sessions/${fetched.checkout_id}`
    );
  });

  it.each(["../../payments", "chk_abc/../../balances", "chk_abc?x=1", ""])(
    "never builds a request path from %j",
    async (checkoutId) => {
      await expect(getCheckoutSession(config, checkoutId)).rejects.toMatchObject({ errorCode: "INVALID_CHECKOUT_ID" });
      expect(fetch).not.toHaveBeenCalled();
    }
  );
});
