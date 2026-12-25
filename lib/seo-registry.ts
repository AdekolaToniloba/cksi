// lib/seo-registry.ts
//
// One list of the designed public pages that search engines should index,
// built from the registries engineers already edit:
//   - PUBLIC_PAGES in lib/public-seo.ts (landing, programme and press pages)
//   - CURATED_ALBUMS and CURATED_STORIES in components/cksi/designed-content.ts
// The sitemap, the album and story metadata, the Insights checks and the CI
// technical SEO test all read from here, so adding a page to those registries
// is enough for it to be listed. Published database records (historic blog
// posts and gallery events) are added by app/sitemap.ts.
import {
  ALBUM_BASE,
  CURATED_ALBUMS,
  CURATED_STORIES,
  STORY_BASE,
  type CuratedEntry,
} from "@/components/cksi/designed-content";
import { CKSI_ROUTE_PATHS } from "@/components/cksi/route-map";
import { PUBLIC_PAGES } from "@/lib/public-seo";

export type IndexableKind = "page" | "album" | "story";

export interface IndexableRoute {
  path: string;
  kind: IndexableKind;
  title: string;
  description: string;
  image?: string;
}

/** Metadata input for a curated album page (title format kept from before). */
export function curatedAlbumSeo(album: CuratedEntry) {
  return { title: `${album.title} — CKSI Gallery`, description: album.description, url: ALBUM_BASE + album.key, image: album.image };
}

/** Metadata input for a curated story page (title format kept from before). */
export function curatedStorySeo(story: CuratedEntry) {
  return {
    title: `${story.title} | CKSI`,
    description: story.description,
    url: STORY_BASE + story.key,
    image: story.image,
    type: "article" as const,
  };
}

export function indexableRoutes(): IndexableRoute[] {
  const pages = (Object.keys(PUBLIC_PAGES) as (keyof typeof PUBLIC_PAGES)[]).map((path) => ({
    path,
    kind: "page" as const,
    title: PUBLIC_PAGES[path].title,
    description: PUBLIC_PAGES[path].description,
  }));
  const albums = Object.values(CURATED_ALBUMS).map((album) => {
    const seo = curatedAlbumSeo(album);
    return { path: seo.url, kind: "album" as const, title: seo.title, description: seo.description, image: seo.image };
  });
  const stories = Object.values(CURATED_STORIES).map((story) => {
    const seo = curatedStorySeo(story);
    return { path: seo.url, kind: "story" as const, title: seo.title, description: seo.description, image: seo.image };
  });
  return [...pages, ...albums, ...stories];
}

/**
 * Designed routes that stay out of the sitemap, with the reason. Each one sets
 * noindex in its metadata (checked in CI). Admin, API and sign-in paths are not
 * designed routes and are blocked in app/robots.ts.
 */
export const EXCLUDED_ROUTES: Readonly<Record<string, string>> = {
  "/directory": "Utility index of every page (noindex, follow)",
  "/directory/error": "Error page preview (noindex)",
  "/donate/demo": "Checkout demonstration (noindex)",
  "/donate/success": "Payment result page (noindex)",
};

export interface RegistryReport {
  indexable: number;
  byKind: Record<IndexableKind, number>;
  /** Designed routes that are neither indexable nor deliberately excluded. */
  unclassified: string[];
  /** Indexable paths that are not in the route map (would render the 404 design). */
  unknownPaths: string[];
  missingMetadata: string[];
  duplicateTitles: string[];
  duplicatePaths: string[];
}

function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const value of values) (seen.has(value) ? repeated : seen).add(value);
  return [...repeated];
}

/** Checks that need only the code registries, so they also run in the deployed app. */
export function registryReport(routes: IndexableRoute[] = indexableRoutes(), designed: readonly string[] = CKSI_ROUTE_PATHS): RegistryReport {
  const indexablePaths = new Set(routes.map((route) => route.path));
  const byKind: Record<IndexableKind, number> = { page: 0, album: 0, story: 0 };
  for (const route of routes) byKind[route.kind] += 1;
  return {
    indexable: indexablePaths.size,
    byKind,
    unclassified: designed.filter((path) => !indexablePaths.has(path) && !(path in EXCLUDED_ROUTES)),
    unknownPaths: [...indexablePaths].filter((path) => !designed.includes(path)),
    missingMetadata: routes.filter((route) => !route.title.trim() || !route.description.trim()).map((route) => route.path),
    duplicateTitles: duplicates(routes.map((route) => route.title)),
    duplicatePaths: duplicates(routes.map((route) => route.path)),
  };
}
