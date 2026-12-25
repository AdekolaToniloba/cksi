// /partnerships → design-review/pages/partnerships.html with the live partnership form (notice + form + done) in the sheet.
import { publicPageMetadata } from "@/lib/public-seo";
import { PartnershipsPage } from "@/components/cksi/pages/partnerships";
import { PartnershipForm } from "@/components/partnerships/partnership-form";

export const metadata = publicPageMetadata("/partnerships");

export default function Page() {
  return <PartnershipsPage formSlot={<PartnershipForm />} />;
}
