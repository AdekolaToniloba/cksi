import { describe, expect, it } from "vitest";

import {
  addDays,
  isIsoDate,
  lagosDate,
  lagosDateRange,
  lagosMidnight,
  parseTrendPeriod,
  reportingWindow,
} from "@/lib/admin/time";
import {
  CONFIRMED_GIFT_WHERE,
  buildDonationWhere,
  classifyDonation,
  clampPage,
  filterToSearchParams,
  giftCount,
  parseDonationFilter,
  reportAmount,
} from "@/lib/admin/donation-reporting";
import { compare } from "@/lib/admin/overview";
import { formatChange, maskEmail } from "@/lib/admin/format";

const reader = (params: Record<string, string>) => (key: string) => params[key] ?? null;

describe("Lagos reporting periods", () => {
  it("treats Lagos midnight as 23:00 UTC the day before", () => {
    expect(lagosMidnight("2026-12-25").toISOString()).toBe("2026-12-24T23:00:00.000Z");
  });

  it("assigns instants to Lagos calendar dates", () => {
    expect(lagosDate(new Date("2026-12-24T22:59:59Z"))).toBe("2026-12-24");
    expect(lagosDate(new Date("2026-12-24T23:00:00Z"))).toBe("2026-12-25");
  });

  it("validates real calendar dates only", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-3")).toBe(false);
    expect(isIsoDate("1999-01-01")).toBe(false);
    expect(() => lagosMidnight("not-a-date")).toThrow(RangeError);
  });

  it("turns inclusive dates into a half-open instant range", () => {
    const range = lagosDateRange("2026-12-01", "2026-12-01");
    expect(range.start?.toISOString()).toBe("2026-11-30T23:00:00.000Z");
    expect(range.end?.toISOString()).toBe("2026-12-01T23:00:00.000Z");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("uses the last complete days and the equal period before them", () => {
    // 10:00 Lagos on 25 Dec: today is not complete, so the window ends on 24 Dec.
    const window = reportingWindow(7, new Date("2026-12-25T09:00:00Z"));
    expect(window.firstDay).toBe("2026-12-18");
    expect(window.lastDay).toBe("2026-12-24");
    expect(window.current.end.toISOString()).toBe("2026-12-24T23:00:00.000Z");
    expect(window.previous.end).toEqual(window.current.start);
    expect(window.current.start.getTime() - window.previous.start.getTime()).toBe(7 * 86_400_000);
  });

  it("only accepts the offered periods", () => {
    expect(parseTrendPeriod("7")).toBe(7);
    expect(parseTrendPeriod("90")).toBe(90);
    expect(parseTrendPeriod("365")).toBe(28);
    expect(parseTrendPeriod(null)).toBe(28);
  });
});

describe("donation filters", () => {
  it("parses valid filters and keeps old export aliases", () => {
    const result = parseDonationFilter(
      reader({ status: "COMPLETED", currency: "USD", startDate: "2026-01-01T00:00:00.000Z", endDate: "2026-01-31", review: "1" })
    );
    expect(result).toEqual({
      ok: true,
      filter: { status: "COMPLETED", currency: "USD", from: "2026-01-01", to: "2026-01-31", review: true },
    });
  });

  it("treats 'all' as no filter", () => {
    expect(parseDonationFilter(reader({ status: "all", currency: "all" }))).toEqual({ ok: true, filter: { review: false } });
  });

  it.each([
    [{ status: "PAID" }, "Invalid status filter"],
    [{ currency: "EUR" }, "Invalid currency filter"],
    [{ from: "2026-13-01" }, "Invalid date filter"],
    [{ from: "2026-02-01", to: "2026-01-01" }, "The start date is after the end date"],
  ])("rejects %o", (params, error) => {
    const result = parseDonationFilter(reader(params));
    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ error, filter: { review: false } });
  });

  it("round-trips filters to a query string", () => {
    const params = filterToSearchParams({ status: "PENDING", from: "2026-01-01", review: true }, { page: "2" });
    expect(params.toString()).toBe("status=PENDING&from=2026-01-01&review=1&page=2");
  });

  it("matches completed gifts on confirmation date and other rows on creation date", () => {
    const where = buildDonationWhere({ from: "2026-12-01", to: "2026-12-01", review: false });
    const between = { gte: new Date("2026-11-30T23:00:00.000Z"), lt: new Date("2026-12-01T23:00:00.000Z") };
    expect(where).toEqual({
      AND: [
        {
          OR: [
            { status: "COMPLETED", confirmedAt: between },
            { status: "COMPLETED", confirmedAt: null, createdAt: between },
            { status: { not: "COMPLETED" }, createdAt: between },
          ],
        },
      ],
    });
    expect(buildDonationWhere({ review: false })).toEqual({});
  });

  it("clamps page numbers", () => {
    expect(clampPage("3")).toBe(3);
    expect(clampPage("-4")).toBe(1);
    expect(clampPage("abc")).toBe(1);
    expect(clampPage("99999999")).toBe(10_000);
  });
});

describe("confirmed gift classification", () => {
  const base = { status: "COMPLETED" as const, amountMinor: 1_000_000n, confirmedAt: new Date(), paymentAttempts: [] };

  it("counts completed rows with an exact amount and confirmation date", () => {
    expect(classifyDonation(base)).toBe("confirmed");
    expect(classifyDonation({ ...base, paymentAttempts: [{ environment: "LIVE", status: "SUCCEEDED" }] })).toBe("confirmed");
  });

  it("never counts sandbox payments", () => {
    expect(classifyDonation({ ...base, paymentAttempts: [{ environment: "SANDBOX", status: "SUCCEEDED" }] })).toBe("sandbox");
  });

  it("flags legacy rows that need reconciliation", () => {
    expect(classifyDonation({ ...base, amountMinor: null })).toBe("needs_reconciliation");
    expect(classifyDonation({ ...base, confirmedAt: null })).toBe("needs_reconciliation");
  });

  it("does not count pending or failed donations", () => {
    expect(classifyDonation({ ...base, status: "PENDING" })).toBe("not_confirmed");
    expect(classifyDonation({ ...base, status: "FAILED" })).toBe("not_confirmed");
  });

  it("keeps the database definition in step with the row classifier", () => {
    expect(CONFIRMED_GIFT_WHERE).toEqual({
      status: "COMPLETED",
      amountMinor: { not: null },
      confirmedAt: { not: null },
      paymentAttempts: { none: { environment: "SANDBOX", status: "SUCCEEDED" } },
    });
  });

  it("reports exact amounts and flags float-only legacy amounts", () => {
    expect(reportAmount({ amount: 0, amountMinor: 5000n, currency: "USD" })).toMatchObject({ exact: true, formatted: "$50.00" });
    expect(reportAmount({ amount: 10000, amountMinor: null, currency: "NGN" })).toMatchObject({ exact: false, formatted: "₦10,000.00" });
  });

  it("counts gifts across currencies without adding amounts", () => {
    expect(giftCount([{ currency: "NGN", count: 1, amountMinor: 1_000_000n }, { currency: "USD", count: 1, amountMinor: 5000n }])).toBe(2);
  });
});

describe("overview formatting", () => {
  it("shows only the absolute change when the previous value was zero", () => {
    expect(compare(4, 0)).toEqual({ absolute: 4, percent: null });
    expect(formatChange(compare(4, 0))).toBe("+4");
  });

  it("shows percent change otherwise", () => {
    expect(formatChange(compare(3, 4))).toBe("−1 (−25%)");
    expect(formatChange(compare(5, 5))).toBe("±0 (±0%)");
  });

  it("masks email addresses for lists", () => {
    expect(maskEmail("jane.doe@example.com")).toBe("j•••@example.com");
    expect(maskEmail(null)).toBe("—");
    expect(maskEmail("broken")).toBe("•••");
  });
});
