import { generateMetadata as createMetadata } from "@/lib/seo";
import { CounsellingPage } from "@/components/cksi/pages/counselling";

export const metadata = createMetadata({
  title: "Understanding your results | CKSI",
  description: "If you’ve had a genotype test and still have questions, ask to speak with a counsellor. You can arrange a conversation without putting your results in a…",
  url: "/programs/genetic-counseling",
});

export default function Page() {
  return (
    <CounsellingPage />
  );
}
