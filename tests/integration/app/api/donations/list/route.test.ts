import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  getSession: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
    donation: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
  },
}));

vi.mock("@/lib/monitoring/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/lib/monitoring/metrics", () => ({
  metrics: {
    collect: vi.fn(),
  },
}));

import { GET } from "@/app/api/donations/list/route";
import { logger } from "@/lib/monitoring/logger";
import { metrics } from "@/lib/monitoring/metrics";
import { prisma } from "@/lib/prisma";
import {
  adminSession,
  anonymousSession,
  mockCurrentRole,
  mockSession,
  userSession,
} from "@/tests/helpers/auth";
import {
  expectAdminJsonSuccess,
  expectForbidden,
  expectUnauthorized,
} from "@/tests/helpers/assertions";
import { createRouteRequest } from "@/tests/helpers/routes";

describe("GET /api/donations/list", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects anonymous requests with a reusable 401 assertion", async () => {
    mockSession(anonymousSession);

    const response = await GET(createRouteRequest("/api/donations/list"));
    const body = await expectUnauthorized(response);

    expect(body.error).toBe("Authentication required.");
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.donation.findMany).not.toHaveBeenCalled();
  });

  it("rejects signed-in non-admins with 403", async () => {
    mockSession(userSession);
    mockCurrentRole(vi.mocked(prisma.user.findUnique), "USER", userSession);

    const response = await GET(createRouteRequest("/api/donations/list"));
    const body = await expectForbidden(response);

    expect(body.error).toBe("Admin access required.");
    expect(prisma.donation.findMany).not.toHaveBeenCalled();
  });

  it("rejects an admin whose role was revoked after sign-in", async () => {
    mockSession(adminSession);
    mockCurrentRole(vi.mocked(prisma.user.findUnique), "USER");

    const response = await GET(createRouteRequest("/api/donations/list"));
    await expectForbidden(response);

    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: adminSession.user.id } })
    );
    expect(prisma.donation.findMany).not.toHaveBeenCalled();
  });

  it("allows admins to call the route with query params", async () => {
    mockSession(adminSession);
    mockCurrentRole(vi.mocked(prisma.user.findUnique), "ADMIN");
    vi.mocked(prisma.donation.findMany).mockResolvedValue([
      {
        id: "donation_123",
        donorName: "Ada Example",
        donorEmail: "ada@example.test",
        donorPhone: null,
        amount: 2500,
        amountMinor: BigInt(250000),
        currency: "NGN",
        provider: "BACHS",
        method: "NGN_CARD",
        confirmedAt: new Date("2026-01-01T00:00:00.000Z"),
        status: "COMPLETED",
        donationType: "ONE_TIME",
        paymentReference: "ref_123",
        campaignId: null,
        isAnonymous: false,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        paymentAttempts: [{ environment: "LIVE", status: "SUCCEEDED" }],
      },
    ] as never);
    vi.mocked(prisma.donation.count).mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    vi.mocked(prisma.donation.groupBy).mockResolvedValue([
      { currency: "NGN", _count: { _all: 1 }, _sum: { amountMinor: BigInt(250000) } },
      { currency: "USD", _count: { _all: 2 }, _sum: { amountMinor: BigInt(7500) } },
    ] as never);

    const response = await GET(
      createRouteRequest("/api/donations/list", {
        query: {
          status: "COMPLETED",
          limit: 2,
          offset: 0,
        },
      })
    );

    const body = await expectAdminJsonSuccess<{
      success: true;
      data: Array<{ id: string; amountExact: string; classification: string; environment: string }>;
      meta: Record<string, unknown>;
    }>(response);

    expect(body.data).toHaveLength(1);
    expect(body.data[0]).toMatchObject({ id: "donation_123", amountExact: "2500.00", classification: "confirmed", environment: "Live" });
    expect(body.meta).toEqual({
      total: 1,
      page: 1,
      pageSize: 2,
      pageCount: 1,
      confirmedTotals: [
        { currency: "NGN", count: 1, amountMinor: "250000", amount: "2500.00", formatted: "₦2,500.00" },
        { currency: "USD", count: 2, amountMinor: "7500", amount: "75.00", formatted: "$75.00" },
      ],
      needsReconciliation: 0,
    });
    expect(prisma.donation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { AND: [{ status: "COMPLETED" }] },
        take: 2,
        skip: 0,
      })
    );
    expect(metrics.collect).toHaveBeenCalledTimes(2);
    expect(logger.info).toHaveBeenCalledWith("Admin accessed donation list", {
      count: 1,
    });
  });

  it("rejects an invalid filter with 400 before querying", async () => {
    mockSession(adminSession);
    mockCurrentRole(vi.mocked(prisma.user.findUnique), "ADMIN");

    const response = await GET(createRouteRequest("/api/donations/list", { query: { currency: "EUR" } }));

    expect(response.status).toBe(400);
    expect(prisma.donation.findMany).not.toHaveBeenCalled();
  });

  it("does not report a database failure as empty data", async () => {
    mockSession(adminSession);
    mockCurrentRole(vi.mocked(prisma.user.findUnique), "ADMIN");
    vi.mocked(prisma.donation.count).mockRejectedValue(new Error("connection lost"));
    vi.mocked(prisma.donation.findMany).mockResolvedValue([]);
    vi.mocked(prisma.donation.groupBy).mockResolvedValue([] as never);

    const response = await GET(createRouteRequest("/api/donations/list"));

    expect(response.status).toBe(500);
  });
});
