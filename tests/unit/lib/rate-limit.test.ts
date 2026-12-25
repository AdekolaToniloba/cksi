import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const upstash = vi.hoisted(() => ({
  limit: vi.fn(),
  constructed: vi.fn(),
}));

vi.mock("@upstash/redis", () => ({
  Redis: vi.fn(function Redis() {
    return {};
  }),
}));

vi.mock("@upstash/ratelimit", () => {
  const Ratelimit = vi.fn(function Ratelimit(config: unknown) {
    upstash.constructed(config);
    return { limit: upstash.limit };
  }) as unknown as { slidingWindow: (limit: number, window: string) => unknown };
  Ratelimit.slidingWindow = (limit: number, window: string) => ({ limit, window });
  return { Ratelimit };
});

async function loadLimiter() {
  vi.resetModules();
  return import("@/lib/rate-limit");
}

describe("shared rate limiter", () => {
  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  describe("local fallback", () => {
    it("blocks after the policy limit and reports when to retry", async () => {
      const { checkRateLimit, RATE_LIMITS } = await loadLimiter();

      for (let i = 0; i < RATE_LIMITS.contact.limit; i++) {
        expect((await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4")).success).toBe(true);
      }
      const blocked = await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4");

      expect(blocked.success).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    });

    it("keeps each route's quota separate for the same client", async () => {
      const { checkRateLimit, RATE_LIMITS } = await loadLimiter();

      for (let i = 0; i <= RATE_LIMITS.contact.limit; i++) {
        await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4");
      }

      expect((await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4")).success).toBe(false);
      expect((await checkRateLimit(RATE_LIMITS.newsletter, "1.2.3.4")).success).toBe(true);
      expect((await checkRateLimit(RATE_LIMITS.volunteer, "1.2.3.4")).success).toBe(true);
    });

    it("keeps different clients separate", async () => {
      const { checkRateLimit, RATE_LIMITS } = await loadLimiter();

      for (let i = 0; i <= RATE_LIMITS.contact.limit; i++) {
        await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4");
      }

      expect((await checkRateLimit(RATE_LIMITS.contact, "5.6.7.8")).success).toBe(true);
    });
  });

  describe("with Upstash configured", () => {
    beforeEach(() => {
      process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.test";
      process.env.UPSTASH_REDIS_REST_TOKEN = "token";
    });

    it("namespaces counters by environment, policy and identifier", async () => {
      upstash.limit.mockResolvedValue({
        success: true,
        remaining: 2,
        reset: Date.now() + 30_000,
      });
      const { checkRateLimit, RATE_LIMITS } = await loadLimiter();

      const result = await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4");

      expect(result).toMatchObject({ success: true, remaining: 2 });
      expect(upstash.limit).toHaveBeenCalledWith("cksi:test:contact:1.2.3.4");
      expect(upstash.constructed).toHaveBeenCalledWith(
        expect.objectContaining({ limiter: { limit: 3, window: "60 s" } })
      );
    });

    it("allows the request if Upstash is unreachable", async () => {
      upstash.limit.mockRejectedValue(new Error("network down"));
      const { checkRateLimit, RATE_LIMITS } = await loadLimiter();

      const result = await checkRateLimit(RATE_LIMITS.contact, "1.2.3.4");

      expect(result.success).toBe(true);
    });
  });
});
