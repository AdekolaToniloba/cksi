// lib/donations/serialize.ts
//
// JSON-safe view of a donation for admin APIs. Prisma returns BigInt for exact
// money, which JSON.stringify cannot serialize, so never return raw rows.
import type { Donation } from "@prisma/client";
import { minorToLegacyFloat, minorToMajorString } from "@/lib/money";

export type DonationDTO = {
  id: string;
  donorName: string | null;
  donorEmail: string;
  donorPhone: string | null;
  /** Numeric amount in major units, kept for existing admin screens. */
  amount: number;
  /** Exact amount in major units as a decimal string, e.g. "10000.00". */
  amountExact: string;
  currency: string;
  status: Donation["status"];
  provider: Donation["provider"];
  method: Donation["method"];
  donationType: Donation["donationType"];
  paymentReference: string;
  campaignId: string | null;
  isAnonymous: boolean;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export function toDonationDTO(donation: Donation): DonationDTO {
  const exactMinor = donation.amountMinor ?? BigInt(Math.round(donation.amount * 100));
  return {
    id: donation.id,
    donorName: donation.donorName,
    donorEmail: donation.donorEmail,
    donorPhone: donation.donorPhone,
    amount: minorToLegacyFloat(exactMinor),
    amountExact: minorToMajorString(exactMinor),
    currency: donation.currency,
    status: donation.status,
    provider: donation.provider,
    method: donation.method,
    donationType: donation.donationType,
    paymentReference: donation.paymentReference,
    campaignId: donation.campaignId,
    isAnonymous: donation.isAnonymous,
    confirmedAt: donation.confirmedAt?.toISOString() ?? null,
    createdAt: donation.createdAt.toISOString(),
    updatedAt: donation.updatedAt.toISOString(),
  };
}
