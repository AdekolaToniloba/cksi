import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  donation: { findMany: vi.fn() },
}));

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { GET } from "@/app/api/donations/export/route";
import { resetLocalRateLimits } from "@/lib/rate-limit";
import { adminSession, mockCurrentRole, mockSession } from "@/tests/helpers/auth";
import { createRouteRequest } from "@/tests/helpers/routes";

const donation = {
  id: "donation_1",
  donorName: "Ada Example",
  donorEmail: "ada@example.test",
  donorPhone: null,
  amount: 2500,
  currency: "NGN",
  status: "COMPLETED",
  donationType: "ONE_TIME",
  paymentReference: "CKSI_ref_1",
  paystackReference: null,
  campaignId: null,
  isAnonymous: false,
  createdAt: new Date("2026-01-02T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

describe("GET /api/donations/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetLocalRateLimits();
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "ADMIN");
    prismaMock.donation.findMany.mockResolvedValue([donation]);
  });

  it("rejects an unknown status filter instead of passing it to the database", async () => {
    const response = await GET(
      createRouteRequest("/api/donations/export", { query: { status: "PAID; DROP" } })
    );

    expect(response.status).toBe(400);
    expect(prismaMock.donation.findMany).not.toHaveBeenCalled();
  });

  it.each([["startDate"], ["endDate"]])("rejects an invalid %s", async (field) => {
    const response = await GET(
      createRouteRequest("/api/donations/export", { query: { [field]: "not-a-date" } })
    );

    expect(response.status).toBe(400);
    expect(prismaMock.donation.findMany).not.toHaveBeenCalled();
  });

  it("applies valid status and date filters", async () => {
    const response = await GET(
      createRouteRequest("/api/donations/export", {
        query: {
          status: "COMPLETED",
          startDate: "2026-01-01",
          endDate: "2026-01-31",
          format: "json",
        },
      })
    );

    expect(response.status).toBe(200);
    expect(prismaMock.donation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "COMPLETED",
          createdAt: {
            gte: new Date("2026-01-01"),
            lte: new Date("2026-01-31"),
          },
        },
      })
    );
  });

  it("returns a CSV attachment by default", async () => {
    const response = await GET(createRouteRequest("/api/donations/export"));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/csv");
    expect(response.headers.get("content-disposition")).toContain(
      "cksi-donations-all-to-all.csv"
    );
    const csv = await response.text();
    expect(csv.split("\n")).toHaveLength(2);
    expect(csv).toContain('"ada@example.test"');
  });
});
