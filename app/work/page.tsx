import { publicPageMetadata } from "@/lib/public-seo";
import { WorkPage } from "@/components/cksi/pages/work";

export const metadata = publicPageMetadata("/work");

export default function Page() {
  return (
    <WorkPage />
  );
}
