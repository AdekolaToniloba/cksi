import { DataPage } from "@/components/cksi/data-page";
import { ErrorPage } from "@/components/cksi/pages/error";

/** Shows the same screen as app/error.tsx without raising or logging an error. */
export function ErrorBoundaryPreview() {
  return (
    <>
      <DataPage value="error" />
      <ErrorPage />
    </>
  );
}
