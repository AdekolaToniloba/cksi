import { generateMetadata as createMetadata } from "@/lib/seo";
import { PressPage } from "@/components/cksi/pages/press";

export const metadata = createMetadata({
  title: "In the press | CKSI",
  description: "In an interview with BO News, co-founder Tofunmi Adekola discusses community testing and the Red Umbrella Walk.",
  url: "/press",
});

export default function Page() {
  return (
    <PressPage />
  );
}
