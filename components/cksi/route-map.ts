/* data-page + <main> class for each public route (routes.json keys). Curated albums/stories use their own static
   paths; any other /gallery/<slug> or /blog/<slug> is a DB record rendered by EventLayout / ArticleLayout. */
export type CksiRoute = { page: string; mainClass: string };

const ROUTES: Record<string, CksiRoute> = {
  "/": { page: "home", mainClass: "" },
  "/about": { page: "about", mainClass: "inside" },
  "/about/leadership": { page: "leadership", mainClass: "inside" },
  "/about/faq": { page: "faq", mainClass: "inside" },
  "/work": { page: "work", mainClass: "inside" },
  "/work/places": { page: "places", mainClass: "inside" },
  "/programs": { page: "programs", mainClass: "inside" },
  "/programs/genotype-testing": { page: "testing", mainClass: "inside" },
  "/programs/genetic-counseling": { page: "counselling", mainClass: "inside" },
  "/programs/family-support": { page: "families", mainClass: "inside" },
  "/programs/campus-tour": { page: "campus", mainClass: "inside" },
  "/press": { page: "press", mainClass: "inside" },
  "/blog": { page: "stories", mainClass: "inside" },
  "/blog/stories/screening-story": { page: "screening-story", mainClass: "inside" },
  "/blog/stories/families-story": { page: "families-story", mainClass: "inside" },
  "/gallery": { page: "gallery", mainClass: "inside" },
  "/gallery/albums/walk": { page: "walk", mainClass: "inside" },
  "/gallery/albums/iwaya": { page: "iwaya", mainClass: "inside" },
  "/gallery/albums/unilag": { page: "unilag", mainClass: "inside" },
  "/gallery/albums/igando": { page: "igando", mainClass: "inside" },
  "/gallery/albums/yaba": { page: "yaba", mainClass: "inside" },
  "/gallery/albums/lasu": { page: "lasu", mainClass: "inside" },
  "/gallery/albums/quiz": { page: "quiz", mainClass: "inside" },
  "/contact": { page: "contact", mainClass: "inside" },
  "/partnerships": { page: "partnerships", mainClass: "inside" },
  "/volunteer": { page: "volunteer", mainClass: "inside" },
  "/donate": { page: "donate", mainClass: "inside" },
  "/donate/demo": { page: "donate-demo", mainClass: "inside" },
  "/donate/success": { page: "donate-success", mainClass: "inside" },
  "/directory": { page: "directory", mainClass: "inside" },
  "/directory/error": { page: "error", mainClass: "inside" },
};

/** Every designed public route, for the sitemap and technical SEO checks (lib/seo-registry.ts). */
export const CKSI_ROUTE_PATHS: readonly string[] = Object.keys(ROUTES);

const NOT_FOUND: CksiRoute = { page: "404", mainClass: "inside" };
const ARTICLE: CksiRoute = { page: "article", mainClass: "inside" };
const EVENT: CksiRoute = { page: "event", mainClass: "inside" };

function isChildOf(path: string, prefix: string) {
  return path.startsWith(prefix) && path.length > prefix.length && !path.slice(prefix.length).includes("/");
}

export function resolveCksiRoute(pathname: string): CksiRoute {
  let path = pathname;
  try {
    path = decodeURI(pathname);
  } catch {
    // keep the raw pathname
  }
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (Object.prototype.hasOwnProperty.call(ROUTES, path)) return ROUTES[path];
  if (isChildOf(path, "/blog/")) return ARTICLE;
  if (isChildOf(path, "/gallery/")) return EVENT;
  return NOT_FOUND;
}
