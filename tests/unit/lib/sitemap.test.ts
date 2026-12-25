import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ posts: vi.fn(), events: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { blogPost: { findMany: mocks.posts }, galleryEvent: { findMany: mocks.events } } }));
vi.mock("next/cache", () => ({ unstable_cache: (callback: () => Promise<unknown>) => callback }));

import sitemap, { dynamic } from "@/app/sitemap";
import robots from "@/app/robots";
import { indexableRoutes } from "@/lib/seo-registry";

describe("public sitemap and robots", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.posts.mockResolvedValue([]);
    mocks.events.mockResolvedValue([]);
  });

  it("lists all public landing pages and published dynamic records only", async () => {
    const updatedAt = new Date("2026-01-02T00:00:00Z");
    mocks.posts.mockResolvedValue([{ id: "post", slug: "awareness", updatedAt }]);
    mocks.events.mockResolvedValue([{ id: "event", slug: "community-outreach", updatedAt }]);
    const entries = await sitemap();
    expect(entries).toHaveLength(indexableRoutes().length + 2);
    expect(entries).toContainEqual({ url: "https://cksi.org/blog/awareness", lastModified: updatedAt });
    expect(entries).toContainEqual({ url: "https://cksi.org/gallery/community-outreach", lastModified: updatedAt });
    expect(mocks.posts).toHaveBeenCalledWith(expect.objectContaining({ where: { status: "PUBLISHED" } }));
    expect(mocks.events).toHaveBeenCalledWith(expect.objectContaining({ where: { isPublished: true } }));
    expect(entries.every(({ url }) => url.startsWith("https://cksi.org/"))).toBe(true);
    expect(entries.some(({ url }) => /admin|auth|login|demo|success/.test(url))).toBe(false);
    expect(entries[0]).not.toHaveProperty("lastModified");
    expect(dynamic).toBe("force-dynamic");
  });

  it("lists Press, the four programme pages, seven curated albums and two curated stories", async () => {
    const urls = (await sitemap()).map(({ url }) => url);
    for (const path of [
      "/press",
      "/programs/genotype-testing", "/programs/genetic-counseling", "/programs/family-support", "/programs/campus-tour",
      "/gallery/albums/walk", "/gallery/albums/igando", "/gallery/albums/iwaya", "/gallery/albums/yaba",
      "/gallery/albums/lasu", "/gallery/albums/unilag", "/gallery/albums/quiz",
      "/blog/stories/families-story", "/blog/stories/screening-story",
    ]) expect(urls).toContain(`https://cksi.org${path}`);
    expect(urls.some((url) => /\/directory|\/donate\/(demo|success)/.test(url))).toBe(false);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("keeps distinct historic database URLs alongside their curated counterparts", async () => {
    const updatedAt = new Date("2026-01-02T00:00:00Z");
    mocks.events.mockResolvedValue([{ id: "e1", slug: "red-umbrella-walk-2025", updatedAt }]);
    mocks.posts.mockResolvedValue([{ id: "p1", slug: "building-stronger-families-our-fight-against-sickle-cell", updatedAt }]);
    const urls = (await sitemap()).map(({ url }) => url);
    expect(urls).toContain("https://cksi.org/gallery/red-umbrella-walk-2025");
    expect(urls).toContain("https://cksi.org/gallery/albums/walk");
    expect(urls).toContain("https://cksi.org/blog/building-stronger-families-our-fight-against-sickle-cell");
  });

  it("paginates rather than silently truncating published posts", async () => {
    const batch = Array.from({ length: 500 }, (_, index) => ({ id: `post-${index}`, slug: `story-${index}`, updatedAt: new Date("2026-01-01") }));
    mocks.posts.mockResolvedValueOnce(batch).mockResolvedValueOnce([{ id: "last", slug: "last-story", updatedAt: new Date("2026-01-01") }]);
    const entries = await sitemap();
    expect(entries).toHaveLength(indexableRoutes().length + 501);
    expect(mocks.posts).toHaveBeenNthCalledWith(2, expect.objectContaining({ cursor: { id: "post-499" }, skip: 1, take: 500 }));
  });

  it("does not pretend a database failure is a successful empty sitemap", async () => {
    mocks.posts.mockRejectedValue(new Error("Database unavailable"));
    await expect(sitemap()).rejects.toThrow("Database unavailable");
  });

  it("advertises the production sitemap and excludes protected routes for every crawler", () => {
    const result = robots();
    expect(result.sitemap).toBe("https://cksi.org/sitemap.xml");
    expect(result.rules).toMatchObject({ userAgent: "*", allow: "/", disallow: expect.arrayContaining(["/admin$", "/admin/", "/api/", "/auth/", "/login$"]) });
    // Utility pages remain crawlable so their noindex metadata can be read.
    expect(result.rules).toMatchObject({ disallow: expect.not.arrayContaining(["/donate/success", "/donate/demo"]) });
  });
});
