import { generateMetadata as createMetadata } from "@/lib/seo";
import { CampusPage } from "@/components/cksi/pages/campus";

export const metadata = createMetadata({
  title: "Red Campus Tour | CKSI",
  description: "One question travels from classroom to radio studio. What do you want to know about your genotype?",
  url: "/programs/campus-tour",
});

export default function Page() {
  return (
    <CampusPage />
  );
}
