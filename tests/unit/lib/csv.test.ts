import { describe, expect, it } from "vitest";

import { csvCell, toCsv } from "@/lib/csv";

describe("csvCell", () => {
  it.each([
    ["=HYPERLINK(\"http://evil.test\",\"click\")", "\"'=HYPERLINK(\"\"http://evil.test\"\",\"\"click\"\")\""],
    ["+1+cmd|' /C calc'!A0", "\"'+1+cmd|' /C calc'!A0\""],
    ["-2+3", "\"'-2+3\""],
    ["@SUM(A1:A2)", "\"'@SUM(A1:A2)\""],
    ["\tTAB", "\"'\tTAB\""],
  ])("neutralizes formula-looking text %s", (input, expected) => {
    expect(csvCell(input)).toBe(expected);
  });

  it("keeps quotes, commas and newlines inside one cell", () => {
    expect(csvCell('Ada "Ace", Lagos\nNigeria')).toBe('"Ada ""Ace"", Lagos\nNigeria"');
  });

  it("leaves numbers, including negatives, as data", () => {
    expect(csvCell(-2500)).toBe('"-2500"');
    expect(csvCell(2500.5)).toBe('"2500.5"');
  });

  it("serializes empty values and dates predictably", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
    expect(csvCell(new Date("2026-01-02T03:04:05.000Z"))).toBe('"2026-01-02T03:04:05.000Z"');
  });

  it("preserves accented names", () => {
    expect(csvCell("Adébáyọ̀ O'Neil")).toBe("\"Adébáyọ̀ O'Neil\"");
  });
});

describe("toCsv", () => {
  it("joins rows with CRLF so every row survives intact", () => {
    expect(toCsv([["Name", "Email"], ["Ada", "=cmd"]])).toBe(
      '"Name","Email"\r\n"Ada","\'=cmd"'
    );
  });
});
