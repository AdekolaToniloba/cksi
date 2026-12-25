// Technical SEO checks for CI. They read the same registries engineers edit
// (route map, PUBLIC_PAGES, curated albums and stories), load each route's real
// metadata from app/, and server-render each designed page to check internal
// links and local assets. Database reads are stubbed to "no records", so only
// code-owned content is checked here.
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Metadata } from "next";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => {
  const none = async () => [];
  const zero = async () => 0;
  return {
    prisma: {
      blogPost: { findMany: none, count: zero },
      galleryEvent: { findMany: none },
      galleryMedia: { findMany: none, groupBy: none },
    },
  };
});
vi.mock("next/cache", () => ({ unstable_cache: <T,>(callback: T) => callback }));

import { CookieConsentContext, type CookieConsentState } from "@/hooks/use-cookie-consent";
import { CKSI_ROUTE_PATHS } from "@/components/cksi/route-map";
import { SiteFooter } from "@/components/cksi/site-footer";
import { SiteHeader } from "@/components/cksi/site-header";
import { siteUrl } from "@/lib/seo";
import { EXCLUDED_ROUTES, indexableRoutes, registryReport } from "@/lib/seo-registry";

const ROOT = process.cwd();
const APP = path.join(ROOT, "app");
const PUBLIC = path.join(ROOT, "public");

type PageFile = { file: string; segments: string[] };
type RouteModule = {
  default?: (props: Record<string, unknown>) => unknown;
  metadata?: Metadata;
  generateMetadata?: (props: Record<string, unknown>) => Promise<Metadata>;
};

function pageFiles(dir = APP, segments: string[] = []): PageFile[] {
  const found: PageFile[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (["admin", "api"].includes(entry) && segments.length === 0) continue;
      const next = /^\(.*\)$/.test(entry) ? segments : [...segments, entry];
      found.push(...pageFiles(full, next));
    } else if (entry === "page.tsx") {
      found.push({ file: full, segments });
    }
  }
  return found;
}

const PAGES = pageFiles();

/** The app/ page file serving a designed path, with any dynamic params. */
function resolvePage(routePath: string): { file: string; params: Record<string, string> } | undefined {
  const parts = routePath.split("/").filter(Boolean);
  const exact = PAGES.find((page) => page.segments.join("/") === parts.join("/"));
  if (exact) return { file: exact.file, params: {} };
  for (const page of PAGES) {
    if (page.segments.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const matches = page.segments.every((segment, i) => {
      const dynamic = /^\[(\w+)\]$/.exec(segment);
      if (dynamic) params[dynamic[1]] = parts[i];
      return Boolean(dynamic) || segment === parts[i];
    });
    if (matches) return { file: page.file, params };
  }
  return undefined;
}

const props = (params: Record<string, string>) => ({ params: Promise.resolve(params), searchParams: Promise.resolve({}) });

/** The metadata the route actually ships: the page's own, else the nearest layout's below the root. */
async function routeMetadata(routePath: string): Promise<Metadata> {
  const page = resolvePage(routePath);
  if (!page) throw new Error(`No app/ page serves ${routePath}`);
  let dir = path.dirname(page.file);
  const candidates = [page.file];
  while (dir !== APP) {
    const layout = path.join(dir, "layout.tsx");
    if (existsSync(layout)) candidates.push(layout);
    dir = path.dirname(dir);
  }
  for (const file of candidates) {
    const mod = (await import(/* @vite-ignore */ file)) as RouteModule;
    if (mod.metadata) return mod.metadata;
    if (mod.generateMetadata) return mod.generateMetadata(props(page.params));
  }
  throw new Error(`${routePath} has no metadata of its own and would inherit the site default`);
}

const noop = () => undefined;
const CONSENT: CookieConsentState = {
  isReady: true, hasConsent: false, showBanner: false, showPreferences: false,
  preferences: { strictly_necessary: true, analytical: false, targeting: false, functional: false },
  acceptAll: noop, acceptSelected: noop, rejectAll: noop, openPreferences: noop, closePreferences: noop, updatePreference: noop,
};
const render = (element: ReactElement) => renderToStaticMarkup(createElement(CookieConsentContext.Provider, { value: CONSENT }, element));

async function renderRoute(routePath: string): Promise<string> {
  const page = resolvePage(routePath)!;
  const mod = (await import(/* @vite-ignore */ page.file)) as RouteModule;
  const Page = mod.default!;
  const element = Page.constructor.name === "AsyncFunction"
    ? ((await Page(props(page.params))) as ReactElement)
    : createElement(Page as (p: Record<string, unknown>) => ReactElement, props(page.params));
  return render(element);
}

function references(html: string): { links: string[]; assets: string[] } {
  const links: string[] = [];
  const assets: string[] = [];
  for (const [, attr, value] of html.matchAll(/\s(href|src|srcset|poster|content)="([^"]*)"/gi)) {
    const urls = attr.toLowerCase() === "srcset" ? value.split(",").map((part) => part.trim().split(/\s+/)[0]) : [value];
    for (const raw of urls) {
      const url = raw.replace(/&amp;/g, "&");
      if (!url.startsWith("/") || url.startsWith("//")) continue;
      const pathname = url.split(/[?#]/)[0];
      if (/\.[a-z0-9]{2,5}$/i.test(pathname)) assets.push(pathname);
      else if (attr.toLowerCase() === "href") links.push(pathname || "/");
    }
  }
  return { links, assets };
}

const localAssetExists = (asset: string) => existsSync(path.join(PUBLIC, decodeURIComponent(asset)));
const canonicalOf = (metadata: Metadata) => String(metadata.alternates?.canonical ?? "");
const robotsIndex = (metadata: Metadata) => (typeof metadata.robots === "object" && metadata.robots ? metadata.robots.index : undefined);
const titleOf = (metadata: Metadata) => {
  const title = metadata.title;
  return typeof title === "string" ? title : title && "absolute" in title ? title.absolute : "";
};

describe("technical SEO: registries", () => {
  it("classifies every designed route as indexable or deliberately excluded", () => {
    const report = registryReport();
    expect(report.unclassified).toEqual([]);
    expect(report.unknownPaths).toEqual([]);
    expect(report.missingMetadata).toEqual([]);
    expect(report.duplicateTitles).toEqual([]);
    expect(report.duplicatePaths).toEqual([]);
    expect(report.byKind).toEqual({ page: 18, album: 7, story: 2 });
    for (const excluded of Object.keys(EXCLUDED_ROUTES)) expect(CKSI_ROUTE_PATHS).toContain(excluded);
  });

  it("serves every designed route from a real app/ page", () => {
    const missing = CKSI_ROUTE_PATHS.filter((routePath) => !resolvePage(routePath));
    expect(missing).toEqual([]);
  });
});

describe("technical SEO: shipped metadata", { timeout: 60_000 }, () => {
  it("gives each indexable page a unique title, its own canonical URL, indexing and a social preview that exists", async () => {
    const canonicals = new Map<string, string>();
    const problems: string[] = [];
    for (const route of indexableRoutes()) {
      const metadata = await routeMetadata(route.path);
      const canonical = canonicalOf(metadata);
      if (canonical !== siteUrl(route.path)) problems.push(`${route.path}: canonical ${canonical || "missing"}`);
      if (canonicals.has(canonical)) problems.push(`${route.path}: canonical shared with ${canonicals.get(canonical)}`);
      canonicals.set(canonical, route.path);
      if (titleOf(metadata) !== route.title && route.kind !== "page") problems.push(`${route.path}: title differs from registry`);
      if (!titleOf(metadata) || !metadata.description) problems.push(`${route.path}: missing title or description`);
      if (robotsIndex(metadata) === false) problems.push(`${route.path}: noindex`);
      const og = metadata.openGraph as { url?: string; images?: { url: string }[] } | undefined;
      if (og?.url !== canonical) problems.push(`${route.path}: og:url ${og?.url}`);
      for (const image of og?.images ?? []) {
        const local = image.url.startsWith(siteUrl("/")) ? new URL(image.url).pathname : null;
        if (local && !localAssetExists(local)) problems.push(`${route.path}: preview image ${local} missing`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("marks every excluded utility page noindex", async () => {
    for (const routePath of Object.keys(EXCLUDED_ROUTES)) {
      expect(robotsIndex(await routeMetadata(routePath)), routePath).toBe(false);
    }
  });
});

/** Links that intentionally lead nowhere, with the reason. */
const INTENTIONAL_LINKS: Readonly<Record<string, string>> = {
  "/missing-cksi-page": "The noindex directory links here to preview the 404 design",
};

describe("technical SEO: rendered links and assets", { timeout: 120_000 }, () => {
  const designed = new Set([...CKSI_ROUTE_PATHS, ...Object.keys(INTENTIONAL_LINKS)]);

  it("links only to designed routes and local files that exist, across every page, header and footer", async () => {
    const problems: string[] = [];
    const sources: [string, string][] = [
      ["header", render(createElement(SiteHeader))],
      ["footer", render(createElement(SiteFooter))],
    ];
    for (const routePath of CKSI_ROUTE_PATHS) sources.push([routePath, await renderRoute(routePath)]);

    let checkedLinks = 0;
    let checkedAssets = 0;
    for (const [source, html] of sources) {
      const { links, assets } = references(html);
      checkedLinks += links.length;
      checkedAssets += assets.length;
      for (const link of links) {
        const normalised = link.length > 1 ? link.replace(/\/+$/, "") : link;
        if (!designed.has(normalised)) problems.push(`${source}: link to ${link}`);
      }
      for (const asset of assets) if (!localAssetExists(asset)) problems.push(`${source}: missing file ${asset}`);
    }
    expect(problems).toEqual([]);
    // Guard against a renderer change silently checking nothing.
    expect(checkedLinks).toBeGreaterThan(200);
    expect(checkedAssets).toBeGreaterThan(200);
  });
});
