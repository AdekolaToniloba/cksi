import { publicPageMetadata } from "@/lib/public-seo";
import { PlacesPage } from "@/components/cksi/pages/places";

export const metadata = publicPageMetadata("/work/places");

export default function Page() {
  return (
    <PlacesPage />
  );
}
