import { publicPageMetadata } from "@/lib/public-seo";
import { FaqPage } from "@/components/cksi/pages/faq";

export const metadata = publicPageMetadata("/about/faq");

export default function Page() {
  return (
    <FaqPage />
  );
}
