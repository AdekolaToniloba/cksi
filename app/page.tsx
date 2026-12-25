// / → design-review/homepage.html
import { publicPageMetadata } from "@/lib/public-seo";
import { HomePage } from "@/components/cksi/pages/homepage";
import { generateStructuredData, SITE_URL, SITE_NAME } from "@/lib/seo";
import { StructuredData } from "@/components/seo/structured-data";

export const metadata = publicPageMetadata("/");

export default function Page() {
  return (
    <>
      <StructuredData data={generateStructuredData("Organization", {})} />
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          url: SITE_URL,
          name: SITE_NAME,
          publisher: { "@id": `${SITE_URL}/#organization` },
          inLanguage: "en-NG",
        }}
      />
      <HomePage />
    </>
  );
}
