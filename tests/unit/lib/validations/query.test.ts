import { describe, expect, it } from "vitest";

import { boundedIntParam, enumParam } from "@/lib/validations/query";

describe("boundedIntParam", () => {
  const bounds = { fallback: 10, min: 1, max: 100 };

  it.each([
    [null, 10],
    ["", 10],
    ["abc", 10],
    ["25", 25],
    ["0", 1],
    ["-5", 1],
    ["1000000", 100],
    ["Infinity", 10],
  ])("maps %j to %d", (raw, expected) => {
    expect(boundedIntParam(raw, bounds)).toBe(expected);
  });
});

describe("enumParam", () => {
  it("accepts allowed values and rejects everything else", () => {
    expect(enumParam("PENDING", ["PENDING", "APPROVED"])).toBe("PENDING");
    expect(enumParam("pending", ["PENDING", "APPROVED"])).toBeNull();
    expect(enumParam(null, ["PENDING"])).toBeNull();
  });
});
