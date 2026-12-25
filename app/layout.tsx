// cksi/app/layout.tsx
import type React from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toast } from "@/components/ui/toast";
import { ThemeProvider } from "@/components/theme-provider";
import { GlobalAlertDialog } from "@/components/global-alert-dialog";
import { CookieProvider } from "@/components/cookies/CookieProvider";
import { MainLayout } from "@/components/layout/main-layout"; // Import the new component
import { SiteHeader } from "@/components/cksi/site-header";
import { SiteFooter } from "@/components/cksi/site-footer";
import { SITE_URL } from "@/lib/seo";

// Self-hosted so builds never fetch from Google Fonts (next/font/google
// failed builds when Google answered with unexpected font URLs). These are
// the same latin-subset files Google serves; public/cksi/*-OFL.txt has the
// licences, and components/cksi/site.css uses the same files.
const dmSerif = localFont({
  src: [
    { path: "../public/cksi/display.woff2", weight: "400", style: "normal" },
    { path: "../public/cksi/italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-dm-serif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const jakarta = localFont({
  src: [
    { path: "../public/cksi/jakarta.woff2", weight: "300 700", style: "normal" },
    { path: "../public/cksi/jakarta-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "CKSI - Couples and Kids Social Initiatives",
  description:
    "Empowering families and children across Nigeria through education, healthcare, and community development programs.",
  keywords: [
    "Nigerian NGO",
    "children",
    "families",
    "education",
    "healthcare",
    "community development",
  ],
  openGraph: {
    title: "CKSI - Couples and Kids Social Initiatives",
    description:
      "Empowering families and children across Nigeria through education, healthcare, and community development programs.",
    type: "website",
    locale: "en_NG",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-NG" suppressHydrationWarning className={`${dmSerif.variable} ${jakarta.variable}`}>
      <body className="font-sans bg-cksi-warm text-cksi-dark antialiased">
        <CookieProvider gtmId={process.env.NEXT_PUBLIC_GTM_ID}>
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            disableTransitionOnChange
          >
            {/* Replace direct Navbar/Main/Footer with the conditional wrapper */}
            <MainLayout header={<SiteHeader />} footer={<SiteFooter />}>{children}</MainLayout>

            <GlobalAlertDialog />
            <Toast />
          </ThemeProvider>
        </CookieProvider>
      </body>
    </html>
  );
}
