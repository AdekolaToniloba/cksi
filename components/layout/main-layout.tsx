// components/layout/main-layout.tsx
"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { resolveCksiRoute } from "@/components/cksi/route-map";
import { SiteEffects } from "@/components/cksi/site-effects";
import { ServerSlot } from "@/components/layout/server-slot";

/**
 * Public routes render inside the CKSI design shell (header/footer are server components passed in by
 * app/layout.tsx). .cksi-site stands in for the prototype <body id="top" data-page>. Admin routes are untouched.
 * Server content sits inside ServerSlot, never directly inside an element (see server-slot.tsx).
 */
export function MainLayout({ children, header, footer }: { children: ReactNode; header?: ReactNode; footer?: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    // Render ONLY children (the AdminLayout will handle the rest)
    return (
      <div className="flex flex-col min-h-screen">
        <ServerSlot>{children}</ServerSlot>
      </div>
    );
  }

  const route = resolveCksiRoute(pathname ?? "/");
  return (
    <div className="cksi-site" id="top" data-page={route.page}>
      <ServerSlot>{header}</ServerSlot>
      <main id="main" className={route.mainClass}>
        <ServerSlot>{children}</ServerSlot>
      </main>
      <ServerSlot>{footer}</ServerSlot>
      <SiteEffects />
    </div>
  );
}
