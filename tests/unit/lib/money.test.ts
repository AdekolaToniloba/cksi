import { describe, expect, it } from "vitest";

import { formatMinor, minorToLegacyFloat, minorToMajorString, parseMajorToMinor } from "@/lib/money";

describe("parseMajorToMinor", () => {
  it.each([
    ["10000", 1000000n],
    ["10000.5", 1000050n],
    ["10000.50", 1000050n],
    ["0.01", 1n],
    [" 250 ", 25000n],
    ["999999999999.99", 99999999999999n],
  ])("parses %j exactly", (input, expected) => {
    expect(parseMajorToMinor(input)).toBe(expected);
  });

  it.each(["", "-5", "+5", "1e3", "1,000", "10.001", ".5", "5.", "NaN", "0x10", "１００"])(
    "rejects %j",
    (input) => {
      expect(parseMajorToMinor(input)).toBeNull();
    }
  );
});

describe("minor unit formatting", () => {
  it("round-trips through the Bachs decimal string format", () => {
    for (const minor of [0n, 1n, 99n, 100n, 1000050n, 99999999999999n]) {
      expect(parseMajorToMinor(minorToMajorString(minor))).toBe(minor);
    }
  });

  it("formats for people with grouping and symbols", () => {
    expect(formatMinor(1000050n, "NGN")).toBe("₦10,000.50");
    expect(formatMinor(1999n, "USD")).toBe("$19.99");
    expect(formatMinor(500n, "GHS")).toBe("GHS 5.00");
  });

  it("produces the legacy Float value without binary drift", () => {
    expect(minorToLegacyFloat(1999n)).toBe(19.99);
  });
});
