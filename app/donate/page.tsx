import { publicPageMetadata } from "@/lib/public-seo";
import { DonateForm } from "@/components/donate/donate-form";
import { getBachsConfig } from "@/lib/payments/bachs/config";
import { getPublishedBankDetails } from "@/lib/donations/bank-details";
import { DonatePage } from "@/components/cksi/pages/donate";

export const metadata = publicPageMetadata("/donate");

function cardCheckoutAvailable(): boolean {
  try {
    return getBachsConfig().checkoutEnabled;
  } catch {
    return false;
  }
}

export default async function DonateRoute({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const { cancelled } = await searchParams;
  // Live checkout form (real card checkout, published-bank guard, transfer notice) fills the design's form slot.
  return (
    <DonatePage
      formSlot={<DonateForm cardAvailable={cardCheckoutAvailable()} bankDetails={getPublishedBankDetails()} cancelled={cancelled === "1"} />}
    />
  );
}
