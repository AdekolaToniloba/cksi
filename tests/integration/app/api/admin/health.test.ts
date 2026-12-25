import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: vi.fn() } },
}));

vi.mock("@/lib/monitoring/health", () => ({
  getHealthStatus: vi.fn(async () => ({
    status: "healthy",
    timestamp: "2026-01-01T00:00:00.000Z",
  })),
}));

import { GET } from "@/app/api/admin/health/route";
import { getHealthStatus } from "@/lib/monitoring/health";
import { resetLocalRateLimits } from "@/lib/rate-limit";
import { anonymousSession, mockSession } from "@/tests/helpers/auth";
import { createRouteRequest } from "@/tests/helpers/routes";

describe("GET /api/admin/health", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetLocalRateLimits();
    mockSession(anonymousSession);
    process.env.HEALTH_CHECK_TOKEN = "monitor-token-for-tests";
  });

  afterEach(() => {
    delete process.env.HEALTH_CHECK_TOKEN;
  });

  it("accepts a monitor presenting HEALTH_CHECK_TOKEN", async () => {
    const response = await GET(
      createRouteRequest("/api/admin/health", {
        headers: { authorization: "Bearer monitor-token-for-tests" },
      })
    );

    expect(response.status).toBe(200);
    expect(getHealthStatus).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a wrong token", "Bearer not-the-token-for-tests"],
    ["a token with a different length", "Bearer short"],
    ["a non-bearer scheme", "Basic monitor-token-for-tests"],
  ])("falls back to admin auth for %s", async (_label, authorization) => {
    const response = await GET(
      createRouteRequest("/api/admin/health", { headers: { authorization } })
    );

    expect(response.status).toBe(401);
    expect(getHealthStatus).not.toHaveBeenCalled();
  });

  it("does not accept any token when HEALTH_CHECK_TOKEN is unset", async () => {
    delete process.env.HEALTH_CHECK_TOKEN;

    const response = await GET(
      createRouteRequest("/api/admin/health", {
        headers: { authorization: "Bearer " },
      })
    );

    expect(response.status).toBe(401);
  });
});
