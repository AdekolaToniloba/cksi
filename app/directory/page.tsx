// /directory → design-review/pages/directory.html
import { generateMetadata as createMetadata } from "@/lib/seo";
import { DIRECTORY_LEAD, DirectoryPage } from "@/components/cksi/pages/directory";

export const metadata = createMetadata({
  title: "All pages | CKSI",
  description: DIRECTORY_LEAD,
  url: "/directory",
  index: false,
  follow: true,
});

export default function Page() {
  return <DirectoryPage />;
}
