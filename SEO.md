# Public website SEO

The canonical production origin is **https://cksi.org**. `lib/seo.ts` owns origin,
metadata and safe JSON-LD helpers. `lib/public-seo.ts` holds the titles and
descriptions of landing, programme and press pages (`PUBLIC_PAGES`).
`lib/seo-registry.ts` combines those with the curated albums and stories in
`components/cksi/designed-content.ts` into one list of indexable designed
routes, and names the deliberately excluded utility routes (`EXCLUDED_ROUTES`).
How engineers add pages is in [PUBLISHING.md](PUBLISHING.md).

- Public pages provide canonical, Open Graph, Twitter and robots metadata.
- Client-rendered programs/gallery indexes use server layouts for metadata.
- Published articles include author/date metadata and Article JSON-LD. Draft
  metadata never exposes unpublished content. Article queries are deduplicated
  between metadata and rendering with React `cache`.
- The homepage includes Organisation and WebSite JSON-LD; gallery details use
  ImageGallery. No unverified telephone numbers or social profiles are included.
- Existing `public/cksi-logo.png` is the default social image. Content-specific
  images take precedence. JSON-LD escapes `<` to prevent script-element injection.
- Donation demo/status pages are `noindex, nofollow` and excluded from the sitemap.
- Blog searches/filters are `noindex, follow`. Paginated blog listings have
  self-canonicals; unrelated tracking parameters are excluded.

## Discovery endpoints

Next.js serves `app/sitemap.ts` as `/sitemap.xml` and `app/robots.ts` as `/robots.txt`.
The obsolete, unserved repository-root files have been replaced.

The sitemap lists every indexable designed route from `lib/seo-registry.ts`
(27 at the time of writing: 18 landing, programme and press pages, 7 curated
albums and 2 curated stories) and every published historic article/gallery
slug, fetched in 500-record query batches, selecting only IDs, slugs and update dates.
Content reads run in parallel and are cached for one hour. Dynamic rendering
avoids requiring the database to build this endpoint. Database errors fail the
request rather than returning an apparently successful, incomplete sitemap.
New publications can take up to an hour to appear. Static pages omit `lastmod`
because there is no reliable content-update timestamp; dynamic entries use their
stored `updatedAt`.

Robots rules apply to all crawlers and exclude admin, API and authentication
paths. Donation utility pages remain crawlable so engines can discover their
`noindex` metadata. Robots rules are **not** access control or a guarantee that
an externally linked URL is removed from search; private routes still require
authentication. Existing admin/auth metadata remains outside this task's scope.

## Technical SEO checks

`tests/unit/lib/technical-seo.test.ts` runs in CI with the rest of the suite. It:

- fails if a route in `components/cksi/route-map.ts` is neither indexable nor in
  `EXCLUDED_ROUTES`, or has no `app/` page;
- loads the metadata each indexable route actually ships and checks a unique
  title, a description, a self canonical, a matching `og:url`, no `noindex` and
  an existing local social image; excluded routes must be `noindex`;
- server-renders every designed page plus the header and footer and fails on
  any internal link to an unknown route or any missing file under `public/`.

Admin → Traffic & SEO repeats the registry checks for the deployed build and
shows Search Console and GA4 figures (see [ANALYTICS.md](ANALYTICS.md)).
Sitemap inclusion does not mean a page is indexed.

Known gaps: a missing `/blog/<slug>` or `/gallery/<slug>` shows the not-found
design with `noindex`, but returns HTTP 200 because the root `loading.tsx`
streams before `notFound()`. The cookie banner links to `/privacy` and
`/terms`, which do not exist yet.

## Deployment checks

1. Redeploy and inspect public HTML for one title, description and canonical.
2. Confirm `/robots.txt` and `/sitemap.xml` respond successfully on `cksi.org`.
3. Verify the production database is available before checking dynamic sitemap
   content; a suspended Neon database cannot supply published records.
4. Submit `https://cksi.org/sitemap.xml` in Google Search Console, and confirm
   the 27 designed URLs plus the published historic records are listed.
5. Configure redirects from any alternate public hosts to `cksi.org` at the
   hosting/DNS layer. Metadata alone does not redirect requests.
6. Inspect published blog/gallery URLs, default social image and utility-page
   `noindex` tags. Search indexing and social-preview caches update asynchronously.

Regression tests: `npm test -- tests/unit/lib/seo.test.ts
tests/unit/lib/sitemap.test.ts tests/unit/lib/public-page-metadata.test.ts
tests/unit/lib/technical-seo.test.ts`.

## Verification

Current evidence for the admin and API work is recorded in
[ADMIN_API_IMPLEMENTATION.md](ADMIN_API_IMPLEMENTATION.md) (Package 3 and the
release summary).
