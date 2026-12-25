import { generateMetadata as createMetadata } from "@/lib/seo";
import { TestingPage } from "@/components/cksi/pages/testing";

export const metadata = createMetadata({
  title: "Genotype testing | CKSI",
  description: "Tell CKSI your town and state. Ask about the next date, who can attend and what the visit will cost before you travel.",
  url: "/programs/genotype-testing",
});

export default function Page() {
  return (
    <TestingPage />
  );
}
