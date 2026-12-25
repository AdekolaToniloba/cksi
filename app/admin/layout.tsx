// cksi/app/admin/layout.tsx
"use client";

import type React from "react";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Providers } from "@/components/providers/session-provider";
import { ServerSlot } from "@/components/layout/server-slot";
import { LayoutDashboard, Inbox, Users, HandCoins, LineChart, Settings, Menu, LogOut } from "lucide-react";

// Only screens that work are listed. Public content (homepage, events,
// photography, stories) is published by engineers in the repository, not here.
const navigation = [
  { name: "Overview", href: "/admin", icon: LayoutDashboard },
  { name: "Inbox", href: "/admin/inbox", icon: Inbox },
  { name: "Volunteers", href: "/admin/volunteers", icon: Users },
  { name: "Donations", href: "/admin/donations", icon: HandCoins },
  { name: "Traffic & SEO", href: "/admin/insights", icon: LineChart },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

// The next-auth session provider lives here, not in the root layout: on public
// pages it would call /api/auth/session (a serverless invocation) on every page
// load and again each time the tab regains focus, for a session nobody reads.
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <AdminShell>{children}</AdminShell>
    </Providers>
  );
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/admin/login");
    }
  }, [status, router]);

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/admin/login" });
  };

  // Don't apply layout to login page
  if (pathname === "/admin/login") {
    return children;
  }

  // Show loading while checking authentication
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Don't render layout if not authenticated
  if (status === "unauthenticated" || !session?.user) {
    return null;
  }

  const Sidebar = ({ className = "" }: { className?: string }) => (
    <div className={`flex flex-col h-full bg-muted/50 ${className}`}>
      <div className="p-6 border-b">
        <h2 className="text-lg font-semibold">CKSI Admin</h2>
        <p className="text-sm text-muted-foreground">{session.user.email}</p>
      </div>
      <nav aria-label="Admin" className="flex-1 p-4 space-y-2">
        {navigation.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active ? "bg-primary text-white" : "hover:bg-muted"
              }`}
              onClick={() => setIsSidebarOpen(false)}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <Sidebar />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <SheetContent side="left" className="p-0 w-72">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <Sidebar />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="lg:pl-72">
        {/* Top Bar */}
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b bg-background px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open admin menu"
            onClick={() => setIsSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>

          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex items-center gap-x-4 lg:gap-x-6">
              <h1 className="text-lg font-semibold">
                {[...navigation].reverse().find((item) => isActive(pathname, item.href))?.name ||
                  "Admin"}
              </h1>
            </div>
            <div className="ml-auto flex items-center gap-x-4 lg:gap-x-6">
              <Link href="/" target="_blank">
                <Button variant="outline" size="sm">
                  View Site
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="py-6">
          <div className="px-4 sm:px-6 lg:px-8">
            <ServerSlot>{children}</ServerSlot>
          </div>
        </main>
      </div>
    </div>
  );
}
