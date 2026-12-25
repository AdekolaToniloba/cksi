import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { indexableRoutes } from "@/lib/seo-registry";
import { siteUrl } from "@/lib/seo";

// Do not require a live database during builds. Successful content reads are
// cached for an hour; dependency failures are not disguised as an empty sitemap.
export const dynamic = "force-dynamic";

const BATCH_SIZE = 500;

async function publishedPosts(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  let cursor: string | undefined;
  while (true) {
    const posts = await prisma.blogPost.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, slug: true, updatedAt: true },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    entries.push(...posts.map((post) => ({
      url: siteUrl(`/blog/${encodeURIComponent(post.slug)}`),
      lastModified: post.updatedAt,
    })));
    if (posts.length < BATCH_SIZE) break;
    cursor = posts[posts.length - 1].id;
  }
  return entries;
}

async function publishedEvents(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  let cursor: string | undefined;
  while (true) {
    const events = await prisma.galleryEvent.findMany({
      where: { isPublished: true },
      select: { id: true, slug: true, updatedAt: true },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    entries.push(...events.map((event) => ({
      url: siteUrl(`/gallery/${encodeURIComponent(event.slug)}`),
      lastModified: event.updatedAt,
    })));
    if (events.length < BATCH_SIZE) break;
    cursor = events[events.length - 1].id;
  }
  return entries;
}

const publishedContent = unstable_cache(
  async () => {
    const [posts, events] = await Promise.all([publishedPosts(), publishedEvents()]);
    return [...posts, ...events];
  },
  ["public-sitemap-cksi-org-v1"],
  { revalidate: 3600 },
);

/**
 * Designed pages come from the shared registry (lib/seo-registry.ts): landing,
 * programme and press pages, the curated albums and the curated stories. Every
 * published historic database post and event keeps its own URL here as well.
 * Utility pages, drafts, admin and API paths are never listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const designed = indexableRoutes().map(({ path }) => ({ url: siteUrl(path) }));
  const listed = new Set(designed.map(({ url }) => url));
  const records = (await publishedContent()).filter(({ url }) => !listed.has(url));
  return [...designed, ...records];
}
