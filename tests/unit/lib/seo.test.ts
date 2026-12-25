import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEFAULT_IMAGE, generateMetadata, generateStructuredData, serializeStructuredData, siteUrl } from "@/lib/seo";
import { PUBLIC_PAGES, publicPageMetadata } from "@/lib/public-seo";

describe("public SEO", () => {
  it("gives every public landing page distinct production metadata and real assets", () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const path of Object.keys(PUBLIC_PAGES) as Array<keyof typeof PUBLIC_PAGES>) {
      const metadata = publicPageMetadata(path);
      expect(metadata.title).toEqual({ absolute: PUBLIC_PAGES[path].title });
      expect(metadata.alternates?.canonical).toBe(siteUrl(path));
      expect(metadata.openGraph).toMatchObject({ url: siteUrl(path), locale: "en_NG" });
      expect(metadata.twitter).toMatchObject({ title: PUBLIC_PAGES[path].title });
      expect(metadata.robots).toMatchObject({ index: true, follow: true });
      expect(path).not.toMatch(/admin|auth|login|success|demo/);
      titles.add(PUBLIC_PAGES[path].title);
      descriptions.add(PUBLIC_PAGES[path].description);
    }
    expect(titles.size).toBe(Object.keys(PUBLIC_PAGES).length);
    expect(descriptions.size).toBe(Object.keys(PUBLIC_PAGES).length);
    expect(existsSync(resolve("public/cksi-logo.png"))).toBe(true);
  });

  it("normalises legacy origins and removes tracking parameters from canonical URLs", () => {
    expect(siteUrl("https://cksi.org.ng/about?utm_source=test#team")).toBe("https://cksi.org/about");
  });

  it("uses the actual logo dimensions and no invented social handle", () => {
    const metadata = generateMetadata({ title: "About", description: "About CKSI" });
    expect(metadata.openGraph).toMatchObject({ images: [{ url: DEFAULT_IMAGE, width: 500, height: 500 }] });
    expect(metadata.twitter).not.toHaveProperty("creator");
  });

  it("supports article metadata without applying article fields to ordinary pages", () => {
    const metadata = generateMetadata({ title: "News", description: "An update", type: "article", publishedTime: "2026-01-01", modifiedTime: "2026-01-02", authors: ["Example Author"] });
    expect(metadata.openGraph).toMatchObject({ type: "article", publishedTime: "2026-01-01", modifiedTime: "2026-01-02", authors: ["Example Author"] });
    expect(publicPageMetadata("/about").openGraph).not.toHaveProperty("publishedTime");
  });

  it("marks donation utility routes noindex using server layouts", () => {
    for (const route of ["success", "demo"]) {
      const source = readFileSync(resolve(`app/donate/${route}/layout.tsx`), "utf8");
      expect(source).toContain("index: false");
      expect(source).toContain("follow: false");
    }
  });

  it("has metadata entry points for server and client public pages", () => {
    for (const path of Object.keys(PUBLIC_PAGES)) {
      const segment = path.startsWith("/about") ? `(about)${path}` : path.slice(1);
      const files = [resolve("app", segment, "page.tsx"), resolve("app", segment, "layout.tsx")];
      expect(files.some((file) => existsSync(file) && /export (const metadata|async function generateMetadata)/.test(readFileSync(file, "utf8")))).toBe(true);
    }
  });

  it("uses production structured data without fabricated contact information", () => {
    const organization = generateStructuredData("Organization", {});
    expect(organization.url).toBe("https://cksi.org");
    expect(organization.logo).toBe(DEFAULT_IMAGE);
    expect(organization).not.toHaveProperty("contactPoint");
    expect(organization).not.toHaveProperty("sameAs");
  });

  it("escapes JSON-LD script terminators without changing the parsed content", () => {
    const data = { name: "</script><script>alert(1)</script>" };
    const serialized = serializeStructuredData(data);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(data);
  });
});
