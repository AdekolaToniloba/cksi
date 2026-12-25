import { describe, expect, it } from "vitest";

import { renderDonationReceipt } from "@/lib/receipts/render";

const details = {
  donorName: "Adébáyọ̀ O'Neil",
  isAnonymous: false,
  amountMinor: 1000050n,
  currency: "NGN",
  method: "NGN_CARD" as const,
  reference: "cksi_don_abc123",
  confirmedAt: new Date("2026-09-27T23:30:00.000Z"), // 28 Sept in Lagos
  siteOrigin: "https://cksi.org",
};

describe("renderDonationReceipt", () => {
  it("states the exact amount, Lagos date, method and reference", () => {
    const { subject, text } = renderDonationReceipt(details);

    expect(subject).toBe("Thank you for your donation to CKSI (₦10,000.50)");
    expect(text).toContain("Dear Adébáyọ̀ O'Neil,");
    expect(text).toContain("Amount: ₦10,000.50 (NGN 10000.50)");
    expect(text).toContain("Date: 28 September 2026");
    expect(text).toContain("Payment method: Card (Naira)");
    expect(text).toContain("Receipt reference: cksi_don_abc123");
    expect(text).toContain("https://cksi.org/contact");
  });

  it("escapes donor-supplied text in the HTML version", () => {
    const { html } = renderDonationReceipt({ ...details, donorName: '<img src=x onerror="alert(1)">' });

    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("does not name anonymous donors", () => {
    const { text, html } = renderDonationReceipt({ ...details, isAnonymous: true });

    expect(text).toContain("Dear friend,");
    expect(html).not.toContain("Adébáyọ̀");
  });

  it("makes no tax-deductibility claims", () => {
    const { text, html } = renderDonationReceipt(details);
    expect(`${text}${html}`.toLowerCase()).not.toMatch(/tax|deductible|exempt/);
  });
});
