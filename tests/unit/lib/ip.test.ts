import { describe, expect, it } from "vitest";

import { getClientIPFromHeaders } from "@/lib/utils/ip";

describe("getClientIPFromHeaders", () => {
  it("prefers the platform-set x-real-ip over x-forwarded-for", () => {
    const headers = new Headers({
      "x-real-ip": "198.51.100.7",
      "x-forwarded-for": "203.0.113.1, 10.0.0.1",
    });

    expect(getClientIPFromHeaders(headers)).toBe("198.51.100.7");
  });

  it("uses the first x-forwarded-for entry when x-real-ip is absent", () => {
    const headers = new Headers({ "x-forwarded-for": " 203.0.113.1 , 10.0.0.1" });

    expect(getClientIPFromHeaders(headers)).toBe("203.0.113.1");
  });

  it("reads plain header records such as NextAuth's request headers", () => {
    expect(getClientIPFromHeaders({ "x-real-ip": "198.51.100.8" })).toBe("198.51.100.8");
  });

  it("returns unknown when no client address is available", () => {
    expect(getClientIPFromHeaders(undefined)).toBe("unknown");
    expect(getClientIPFromHeaders(new Headers())).toBe("unknown");
  });
});
