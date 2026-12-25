import { generateMetadata as createMetadata } from "@/lib/seo";
import { FamiliesPage } from "@/components/cksi/pages/families";

export const metadata = createMetadata({
  title: "Support for families | CKSI",
  description: "A missed week of school. A question from a relative. Sometimes it helps to speak with another parent who has been there. Ask CKSI about groups and family…",
  url: "/programs/family-support",
});

export default function Page() {
  return (
    <FamiliesPage />
  );
}
