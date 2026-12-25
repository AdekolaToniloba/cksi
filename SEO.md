# Public website SEO

The canonical production origin is **https://cksi.org**. `lib/seo.ts` owns origin,
metadata and safe JSON-LD helpers; `lib/public-seo.ts` inventories indexable public
landing pages and their unique titles/descriptions. Authentication and admin
page files are not changed by this implementation.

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

The sitemap lists real public landing pages and all published article/gallery
slugs in 500-record query batches, selecting only IDs, slugs and update dates.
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

## Deployment checks

1. Redeploy and inspect public HTML for one title, description and canonical.
2. Confirm `/robots.txt` and `/sitemap.xml` respond successfully on `cksi.org`.
3. Verify the production database is available before checking dynamic sitemap
   content; a suspended Neon database cannot supply published records.
4. Submit `https://cksi.org/sitemap.xml` in Google Search Console.
5. Configure redirects from any alternate public hosts to `cksi.org` at the
   hosting/DNS layer. Metadata alone does not redirect requests.
6. Inspect published blog/gallery URLs, default social image and utility-page
   `noindex` tags. Search indexing and social-preview caches update asynchronously.

Regression tests: `npm test -- tests/unit/lib/seo.test.ts
tests/unit/lib/sitemap.test.ts tests/unit/lib/public-page-metadata.test.ts`.

## Verification

- All 17 SEO regression tests pass; all 375 non-database unit/API tests pass.
- TypeScript, scoped ESLint and scoped whitespace checks pass.
- An isolated production build passes with existing unrelated lint warnings.
  The isolated build avoids sharing `.next` with the running development server
  and uses dummy database credentials, not production credentials.
- HTTP checks confirm titles, canonicals, social tags and robots metadata on 14
  public routes, plus homepage JSON-LD and the served `/robots.txt`.
- The full suite's real-database tests cannot reach the configured test database.
  Dynamic sitemap/blog content should be checked against a reachable database
  before release; sitemap behaviour is covered with mocked database tests.
