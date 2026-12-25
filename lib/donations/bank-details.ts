// lib/donations/bank-details.ts
//
// CKSI's account for direct naira transfers (REMEDIATION_PLAN.md, DON-04).
// Shown to donors only after someone at CKSI has confirmed these details
// against the bank and set BANK_TRANSFER_DETAILS_CONFIRMED=true.
import "server-only";

export type BankTransferDetails = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

const CKSI_BANK_ACCOUNT: BankTransferDetails = {
  bankName: "United Bank for Africa (UBA)",
  accountNumber: "1016734934",
  accountName: "Couples and kids social initiative",
};

export function getPublishedBankDetails(): BankTransferDetails | null {
  return process.env.BANK_TRANSFER_DETAILS_CONFIRMED?.trim() === "true" ? CKSI_BANK_ACCOUNT : null;
}
