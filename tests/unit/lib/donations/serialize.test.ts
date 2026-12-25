import { describe, expect, it } from "vitest";

import { toDonationDTO } from "@/lib/donations/serialize";

const base = {
  id: "don_1",
  donorName: "Ada",
  donorEmail: "ada@example.com",
  donorPhone: null,
  amount: 10000.5,
  amountMinor: 1000050n,
  currency: "NGN",
  campaignId: null,
  paymentReference: "cksi_don_1",
  paystackReference: null,
  provider: "BACHS" as const,
  method: "NGN_CARD" as const,
  status: "COMPLETED" as const,
  isAnonymous: false,
  donationType: "ONE_TIME" as const,
  receiptRequested: true,
  confirmedAt: new Date("2026-09-27T10:00:00.000Z"),
  createdAt: new Date("2026-09-27T09:59:00.000Z"),
  updatedAt: new Date("2026-09-27T10:00:00.000Z"),
};

describe("toDonationDTO", () => {
  it("is JSON-serializable and uses the exact amount", () => {
    const dto = toDonationDTO(base);

    expect(() => JSON.stringify(dto)).not.toThrow();
    expect(dto).toMatchObject({ amount: 10000.5, amountExact: "10000.50", confirmedAt: "2026-09-27T10:00:00.000Z" });
  });

  it("falls back to the legacy amount for rows not yet backfilled", () => {
    expect(toDonationDTO({ ...base, amountMinor: null, amount: 19.99 }).amountExact).toBe("19.99");
  });
});
