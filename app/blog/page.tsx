// /blog → design-review/pages/stories.html. Curated stories always render; published DB posts are added, filtered by
// ?q= / ?category= and paginated by ?page=.
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { blogIndexMetadata } from "@/lib/public-seo";
import { CURATED_STORIES, CURATED_STORY_SOURCE_SLUGS, type StoryKey } from "@/components/cksi/designed-content";
import { StoryFeature } from "@/components/cksi/story-feature";
import { StoriesPage } from "@/components/cksi/pages/stories";

const PAGE_SIZE = 12;
// Unfiltered listing pages are a handful of URLs, so their database results are
// cached for a minute (historic posts are read-only; see PUBLISHING.md). Search
// and category filters come from the query string and stay uncached: caching
// them would let any visitor create unlimited cache entries.
const LISTING_REVALIDATE_SECONDS = 60; // withdrawal window in PUBLISHING.md
const MAX_CACHED_PAGE = 20;
// Everything the cached query depends on besides the page number, so a change to
// the curated exclusions or page size never reuses rows cached by an older deployment.
const LISTING_CACHE_KEY = ["blog-listing-v2", String(PAGE_SIZE), [...CURATED_STORY_SOURCE_SLUGS].sort().join(",")];

type SearchParam = string | string[] | undefined;
type BlogQuery = { q?: SearchParam; category?: SearchParam; page?: SearchParam };

interface BlogPageProps {
  searchParams: Promise<BlogQuery>;
}

/** Repeated params (?q=a&q=b) arrive as arrays; the first value wins. */
const first = (value: SearchParam) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata({ searchParams }: BlogPageProps): Promise<Metadata> {
  const raw = await searchParams;
  return blogIndexMetadata({ q: first(raw.q), category: first(raw.category), page: first(raw.page) });
}

function hrefFor(query: { q: string; category: string }, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/blog?${search}` : "/blog";
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const raw = await searchParams;
  const q = (first(raw.q) ?? "").trim();
  const category = (first(raw.category) ?? "").trim();
  const requested = Number(first(raw.page));
  const page = Number.isInteger(requested) && requested > 1 ? requested : 1;
  const filtered = Boolean(q || category);

  // Curated stories (static content) match the same filters by their own text; they lead page 1.
  const curated = (Object.keys(CURATED_STORIES) as StoryKey[]).filter((key) => {
    const story = CURATED_STORIES[key];
    if (category && story.category.toLowerCase() !== category.toLowerCase()) return false;
    if (q && !story.search.includes(q.toLowerCase()) && !story.title.toLowerCase().includes(q.toLowerCase())) return false;
    return page === 1;
  });

  const where: Prisma.BlogPostWhereInput = {
    status: "PUBLISHED",
    // DB copies of a curated article (same source slug) are not listed twice; their /blog/[slug] page still works.
    slug: { notIn: [...CURATED_STORY_SOURCE_SLUGS] },
    ...(category ? { category: { equals: category, mode: "insensitive" } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { excerpt: { contains: q, mode: "insensitive" } },
            { content: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  let loadFailed = false;
  type Row = { slug: string; title: string; excerpt: string | null; imageUrl: string | null; category: string | null };
  const load = (): Promise<[number, Row[]]> =>
    Promise.all([
      prisma.blogPost.count({ where }),
      prisma.blogPost.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: { slug: true, title: true, excerpt: true, imageUrl: true, category: true },
      }),
    ]);
  const cacheable = !filtered && page <= MAX_CACHED_PAGE;
  // A failed read throws out of unstable_cache, so failures are never cached.
  const [total, posts]: [number, Row[]] = await (cacheable
    ? unstable_cache(load, LISTING_CACHE_KEY.concat(String(page)), { revalidate: LISTING_REVALIDATE_SECONDS })()
    : load()
  ).catch((error: unknown) => {
    console.error("[blog] could not load published posts", error);
    loadFailed = true;
    return [0, []] as [number, Row[]];
  });

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const query = { q, category };
  return (
    <StoriesPage
      curated={curated}
      showFeatures={!filtered && page === 1}
      filterLabel={filtered ? [q && `“${q}”`, category].filter(Boolean).join(" · ") : undefined}
      clearHref={filtered ? "/blog" : undefined}
      extraStories={posts.map((post) => <StoryFeature key={post.slug} post={post} />)}
      empty={!loadFailed && curated.length === 0 && posts.length === 0}
      loadFailed={loadFailed && (filtered || curated.length === 0)}
      prevHref={page > 1 ? hrefFor(query, Math.min(page - 1, pageCount)) : undefined}
      nextHref={page < pageCount ? hrefFor(query, page + 1) : undefined}
      pageLabel={pageCount > 1 ? `Page ${page} of ${pageCount}` : undefined}
    />
  );
}
