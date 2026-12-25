import { publicPageMetadata } from "@/lib/public-seo";
import { LeadershipPage } from "@/components/cksi/pages/leadership";

export const metadata = publicPageMetadata("/about/leadership");

export default function Page() {
  return (
    <LeadershipPage />
  );
}
