// lib/receipts/render.ts
//
// Donation receipt email. It acknowledges a confirmed donation; it makes no
// tax-deductibility claims (REMEDIATION_PLAN.md, DON-10). Every value placed in
// the HTML is escaped.
import { formatMinor, minorToMajorString } from "@/lib/money";

export type ReceiptDetails = {
  donorName: string | null;
  isAnonymous: boolean;
  amountMinor: bigint;
  currency: string;
  method: "NGN_CARD" | "USD_CARD" | "BANK_TRANSFER" | null;
  reference: string;
  confirmedAt: Date;
  siteOrigin: string;
};

const METHOD_LABEL: Record<NonNullable<ReceiptDetails["method"]>, string> = {
  NGN_CARD: "Card (Naira)",
  USD_CARD: "Card (US Dollar)",
  BANK_TRANSFER: "Bank transfer",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "long",
    timeZone: "Africa/Lagos",
  }).format(date);
}

export function renderDonationReceipt(details: ReceiptDetails) {
  const amount = formatMinor(details.amountMinor, details.currency);
  const date = formatDate(details.confirmedAt);
  const method = details.method ? METHOD_LABEL[details.method] : "Online donation";
  const greetingName = !details.isAnonymous && details.donorName?.trim() ? details.donorName.trim() : "friend";
  const contactUrl = `${details.siteOrigin}/contact`;

  const rows: Array<[string, string]> = [
    ["Amount", `${amount} (${details.currency} ${minorToMajorString(details.amountMinor)})`],
    ["Date", date],
    ["Payment method", method],
    ["Receipt reference", details.reference],
  ];

  const subject = `Thank you for your donation to CKSI (${amount})`;

  const text = [
    `Dear ${greetingName},`,
    "",
    "Thank you for your donation to Couples and Kids Social Initiatives (CKSI). This email confirms we have received it.",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Please keep this email for your records.",
    `Questions about your donation? Contact us at ${contactUrl}`,
    "",
    "With gratitude,",
    "The CKSI team",
    details.siteOrigin,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#faf8f5;font-family:Arial,Helvetica,sans-serif;color:#151c27;">
    <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <tr><td>
        <h1 style="font-size:22px;margin:0 0 16px;">Thank you for your donation</h1>
        <p style="font-size:15px;line-height:1.6;">Dear ${escapeHtml(greetingName)},</p>
        <p style="font-size:15px;line-height:1.6;">Thank you for your donation to Couples and Kids Social Initiatives (CKSI). This email confirms we have received it.</p>
        <table role="presentation" style="width:100%;border-collapse:collapse;margin:24px 0;font-size:14px;">
          ${rows
            .map(
              ([label, value]) =>
                `<tr><td style="padding:8px 0;color:#6b7280;border-bottom:1px solid #eee;">${escapeHtml(label)}</td><td style="padding:8px 0;text-align:right;font-weight:bold;border-bottom:1px solid #eee;">${escapeHtml(value)}</td></tr>`
            )
            .join("\n          ")}
        </table>
        <p style="font-size:14px;line-height:1.6;">Please keep this email for your records. Questions about your donation? <a href="${escapeHtml(contactUrl)}" style="color:#b91c1c;">Contact us</a>.</p>
        <p style="font-size:14px;line-height:1.6;margin-top:24px;">With gratitude,<br />The CKSI team</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}
