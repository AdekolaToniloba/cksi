import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { PUBLIC_PAGES } from "@/lib/public-seo";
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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = Object.keys(PUBLIC_PAGES).map((path) => ({ url: siteUrl(path) }));
  return [...staticPages, ...await publishedContent()];
}
