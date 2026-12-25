import { publicPageMetadata } from "@/lib/public-seo";
import { TestingPage } from "@/components/cksi/pages/testing";

export const metadata = publicPageMetadata("/programs/genotype-testing");

export default function Page() {
  return (
    <TestingPage />
  );
}
