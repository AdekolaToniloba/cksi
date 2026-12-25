import type { ReactNode } from "react";
import { publicPageMetadata } from "@/lib/public-seo";

export const metadata = publicPageMetadata("/programs");

export default function ProgramsLayout({ children }: { children: ReactNode }) {
  return children;
}
