import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  donation: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { POST as createDonation } from "@/app/api/donations/create/route";
import { POST as verifyDonation } from "@/app/api/donations/verify/route";

describe("SEC-01 payment containment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.PAYSTACK_SECRET_KEY = "paystack_test_secret";
  });

  it.each([
    ["a path-traversal reference", "../../customer"],
    ["a query-injection reference", "x/../../transaction?perPage=100"],
    ["an ordinary reference", "CKSI_1700000000000_abc123"],
  ])("retires verification for %s without calling Paystack", async (_label, reference) => {
    const response = await verifyDonation();

    expect(response.status).toBe(410);
    const body = await response.json();
    expect(body).toEqual({
      success: false,
      code: "ENDPOINT_RETIRED",
      error: expect.any(String),
    });
    expect(JSON.stringify(body)).not.toContain(reference);
    expect(fetch).not.toHaveBeenCalled();
    expect(prismaMock.donation.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.donation.update).not.toHaveBeenCalled();
  });

  it("pauses new checkouts without creating a donation record", async () => {
    const response = await createDonation();

    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("86400");
    await expect(response.json()).resolves.toEqual({
      success: false,
      code: "DONATIONS_TEMPORARILY_UNAVAILABLE",
      error: expect.stringContaining("temporarily unavailable"),
    });
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});
