"use client";

import { useEffect } from "react";
import { DataPage } from "@/components/cksi/data-page";
import { ErrorPage } from "@/components/cksi/pages/error";

export default function Error({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <DataPage value="error" />
      <ErrorPage />
    </>
  );
}
