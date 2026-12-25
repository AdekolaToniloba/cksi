// components/layout/main-layout.tsx
"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { resolveCksiRoute } from "@/components/cksi/route-map";
import { SiteEffects } from "@/components/cksi/site-effects";

/**
 * Public routes render inside the CKSI design shell (header/footer are server components passed in by
 * app/layout.tsx). .cksi-site stands in for the prototype <body id="top" data-page>. Admin routes are untouched.
 */
export function MainLayout({ children, header, footer }: { children: ReactNode; header?: ReactNode; footer?: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    // Render ONLY children (the AdminLayout will handle the rest)
    return <div className="flex flex-col min-h-screen">{children}</div>;
  }

  const route = resolveCksiRoute(pathname ?? "/");
  return (
    <div className="cksi-site" id="top" data-page={route.page}>
      {header}
      <main id="main" className={route.mainClass}>
        {children}
      </main>
      {footer}
      <SiteEffects />
    </div>
  );
}
