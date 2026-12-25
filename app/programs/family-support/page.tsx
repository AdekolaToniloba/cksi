import { publicPageMetadata } from "@/lib/public-seo";
import { FamiliesPage } from "@/components/cksi/pages/families";

export const metadata = publicPageMetadata("/programs/family-support");

export default function Page() {
  return (
    <FamiliesPage />
  );
}
