import type { ReactNode } from "react";
import { generateMetadata } from "@/lib/seo";

export const metadata = generateMetadata({
  title: "Donation Status | CKSI",
  description: "Check the status of your donation to CKSI.",
  url: "/donate/success",
  index: false,
  follow: false,
});

export default function DonationStatusLayout({ children }: { children: ReactNode }) {
  return children;
}
