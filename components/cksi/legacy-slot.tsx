/* Hosts an existing (Tailwind) component inside the design shell.
   [data-cksi-legacy] opts the subtree out of the prototype reset in site.css. */
import type { ReactNode } from "react";

export function LegacySlot({ children }: { children: ReactNode }) {
  return <div data-cksi-legacy="">{children}</div>;
}
