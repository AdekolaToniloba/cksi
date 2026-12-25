import { publicPageMetadata } from "@/lib/public-seo";
import { PressPage } from "@/components/cksi/pages/press";

export const metadata = publicPageMetadata("/press");

export default function Page() {
  return (
    <PressPage />
  );
}
