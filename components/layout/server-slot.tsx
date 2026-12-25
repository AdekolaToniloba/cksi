import type { ReactNode } from "react";

/**
 * Renders server-rendered content (a layout's `children`, or a server component passed as a prop)
 * one component below the HTML element that holds it: `<main><ServerSlot>{children}</ServerSlot></main>`.
 *
 * That content can arrive as a lazy element whose RSC chunk is still streaming when hydration starts.
 * When an HTML element's own children suspend, React hydrates that element a second time, from a
 * position it has already moved past, and fails with error #418 (a hydration mismatch) before
 * rendering the page again on the client. With this component in between, the suspension happens
 * here instead, where there is no element to claim twice.
 */
export function ServerSlot({ children }: { children: ReactNode }) {
  return children;
}
