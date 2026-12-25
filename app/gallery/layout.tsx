import type { ReactNode } from "react";
import { publicPageMetadata } from "@/lib/public-seo";

export const metadata = publicPageMetadata("/gallery");

export default function GalleryLayout({ children }: { children: ReactNode }) {
  return children;
}
