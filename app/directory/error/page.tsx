// /directory/error: preview of the real error boundary (app/error.tsx) for the "Recovery screens" list.
import { generateMetadata as createMetadata } from "@/lib/seo";
import { ErrorBoundaryPreview } from "./preview";

export const metadata = createMetadata({
  title: "Page error | CKSI",
  description: "Preview of the page CKSI shows when something goes wrong.",
  url: "/directory/error",
  index: false,
  follow: false,
});

export default function Page() {
  return <ErrorBoundaryPreview />;
}
