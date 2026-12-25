import { publicPageMetadata } from "@/lib/public-seo";
import { CounsellingPage } from "@/components/cksi/pages/counselling";

export const metadata = publicPageMetadata("/programs/genetic-counseling");

export default function Page() {
  return (
    <CounsellingPage />
  );
}
