import type { Metadata } from "next";
import { DataPage } from "@/components/cksi/data-page";
import { NotFoundPage } from "@/components/cksi/pages/not-found";

export const metadata: Metadata = {
  title: "Page not found | CKSI",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <DataPage value="404" />
      <NotFoundPage />
    </>
  );
}
