import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ current: "/about" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

import { MainLayout } from "@/components/layout/main-layout";
import { ServerSlot } from "@/components/layout/server-slot";

// Server content (the page, and the header and footer server components) must sit inside
// ServerSlot, never directly inside an HTML element: when it suspends during hydration,
// React re-claims that element from the wrong position and fails with error #418.
type Found = { parent: unknown };

function parentsOf(target: ReactElement, node: ReactNode, parent: unknown, found: Found[]): Found[] {
  if (node === target) found.push({ parent });
  if (Array.isArray(node)) for (const child of node) parentsOf(target, child, parent, found);
  else if (isValidElement<{ children?: ReactNode }>(node)) parentsOf(target, node.props.children, node.type, found);
  return found;
}

const slot = (name: string) => createElement("section", { "data-slot": name });

describe("MainLayout", () => {
  it.each(["/about", "/blog/some-post"])("renders the page, header and footer of %s inside ServerSlot", (path) => {
    pathname.current = path;
    const [page, header, footer] = [slot("page"), slot("header"), slot("footer")];
    const tree = MainLayout({ children: page, header, footer });
    for (const target of [page, header, footer]) {
      const found = parentsOf(target, tree, null, []);
      expect(found).toHaveLength(1);
      expect(found[0].parent).toBe(ServerSlot);
    }
  });

  it("renders admin pages inside ServerSlot", () => {
    pathname.current = "/admin/inbox";
    const page = slot("page");
    const found = parentsOf(page, MainLayout({ children: page }), null, []);
    expect(found).toHaveLength(1);
    expect(found[0].parent).toBe(ServerSlot);
  });
});
