// scripts/send-test-receipt.ts
//
// Sends ONE sample receipt (subject prefixed "[TEST]") to check email setup:
// SMTP credentials, domain authentication and inbox placement. It uses the real
// receipt template and SMTP settings from .env and does not touch the database.
//
//   npm run email:test -- you@example.com
import { renderDonationReceipt } from "@/lib/receipts/render";
import { getMailTransport } from "@/lib/mail/transport";

async function main() {
  process.loadEnvFile(".env");

  const to = process.argv[2]?.trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new Error("Usage: npm run email:test -- <recipient email>");
  }

  const content = renderDonationReceipt({
    donorName: "Test Donor",
    isAnonymous: false,
    amountMinor: BigInt(1_000_000),
    currency: "NGN",
    method: "NGN_CARD",
    reference: "cksi_don_TEST_ONLY",
    confirmedAt: new Date(),
    siteOrigin: "https://cksi.org",
  });

  const banner =
    '<p style="text-align:center;color:#b91c1c;font-weight:bold;">THIS IS A TEST EMAIL. No donation was made.</p>';
  const bodyStart = content.html.indexOf(">", content.html.indexOf("<body")) + 1;
  const html = content.html.slice(0, bodyStart) + banner + content.html.slice(bodyStart);

  const result = await getMailTransport().send({
    to,
    subject: `[TEST] ${content.subject}`,
    text: `THIS IS A TEST EMAIL. No donation was made.\n\n${content.text}`,
    html,
    headers: { "X-Entity-Ref-ID": `test-${Date.now()}` },
  });

  console.log(`Test receipt accepted by the SMTP server (message id ${result.messageId ?? "n/a"}).`);
}

main().catch((error) => {
  console.error("Test receipt failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
