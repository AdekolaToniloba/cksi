import { generateMetadata } from "@/lib/seo";

// The demo page takes no money; keep it out of search results so nobody
// mistakes it for the real donation page.
export const metadata = generateMetadata({
  title: "Donation demo - CKSI",
  description: "Explore CKSI's demonstration donation flow. This demo does not process real donations.",
  url: "/donate/demo",
  index: false,
  follow: false,
});

export default function DonateDemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
