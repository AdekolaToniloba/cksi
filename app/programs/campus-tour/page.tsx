import { publicPageMetadata } from "@/lib/public-seo";
import { CampusPage } from "@/components/cksi/pages/campus";

export const metadata = publicPageMetadata("/programs/campus-tour");

export default function Page() {
  return (
    <CampusPage />
  );
}
