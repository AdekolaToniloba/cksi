import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config.mjs";

type Redirect = { source: string; destination: string; permanent: boolean };

describe("retired content editors", () => {
  it("send old staff bookmarks to the Overview notice with a temporary redirect", async () => {
    const redirects = (await (nextConfig as { redirects: () => Promise<Redirect[]> }).redirects());
    expect(redirects).toHaveLength(2);
    for (const redirect of redirects) {
      expect(redirect).toMatchObject({ destination: "/admin?notice=publishing", permanent: false });
      expect(redirect.source.startsWith("/admin/:section(homepage|media|blog|gallery)")).toBe(true);
    }
  });

  it("leaves no editor page or content write endpoint behind, and keeps the public readers", () => {
    for (const retired of [
      "app/admin/blog", "app/admin/gallery", "app/admin/media", "app/admin/homepage",
      "app/api/hero", "app/api/homepage", "app/api/admin/gallery", "app/api/storage/cloudinary/upload", "actions/blog.ts",
    ]) expect(existsSync(retired), retired).toBe(false);
    for (const kept of ["app/blog/[slug]/page.tsx", "app/gallery/[slug]/page.tsx", "app/api/gallery/events/route.ts", "app/api/gallery/events/[slug]/route.ts"]) {
      expect(existsSync(kept), kept).toBe(true);
    }
  });
});
