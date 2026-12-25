import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { authOptions } from "@/lib/auth";
import { RATE_LIMITS, resetLocalRateLimits } from "@/lib/rate-limit";

type Authorize = (
  credentials: Record<string, string> | undefined,
  req: { headers?: Record<string, string> }
) => Promise<unknown>;

function getAuthorize(): Authorize {
  const provider = authOptions.providers[0] as unknown as {
    options: { authorize: Authorize };
  };
  return provider.options.authorize;
}

describe("admin login throttling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetLocalRateLimits();
    prismaMock.user.findUnique.mockResolvedValue(null);
  });

  it("stops checking passwords for an account after repeated attempts", async () => {
    const authorize = getAuthorize();
    const attempts = RATE_LIMITS.loginByAccount.limit;

    for (let i = 0; i < attempts; i++) {
      // Rotate IPs so only the per-account limit applies.
      await authorize(
        { email: "Admin@Example.test", password: "wrong-password" },
        { headers: { "x-real-ip": `10.0.0.${i}` } }
      );
    }
    expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(attempts);

    const result = await authorize(
      { email: "admin@example.test", password: "wrong-password" },
      { headers: { "x-real-ip": "10.0.1.1" } }
    );

    expect(result).toBeNull();
    expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(attempts);
  });

  it("stops checking passwords from one IP spraying many accounts", async () => {
    const authorize = getAuthorize();
    const attempts = RATE_LIMITS.loginByIp.limit;

    for (let i = 0; i < attempts; i++) {
      await authorize(
        { email: `user${i}@example.test`, password: "wrong-password" },
        { headers: { "x-real-ip": "203.0.113.9" } }
      );
    }

    await authorize(
      { email: "another@example.test", password: "wrong-password" },
      { headers: { "x-real-ip": "203.0.113.9" } }
    );

    expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(attempts);
  });
});
