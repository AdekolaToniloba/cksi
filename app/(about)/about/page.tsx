import { publicPageMetadata } from "@/lib/public-seo";
import { AboutPage } from "@/components/cksi/pages/about";

export const metadata = publicPageMetadata("/about");

export default function Page() {
  return (
    <AboutPage />
  );
}
