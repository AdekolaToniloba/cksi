# Publishing public content

For engineers adding or withdrawing pages, albums and stories on cksi.org.

Staff no longer edit content in the admin area. The blog, gallery, media and homepage editors have been retired; old bookmarks redirect to the admin Overview with a notice. Public content is code: page components, files under `public/cksi/` and a few registries. Historic database posts and gallery events still render at their original URLs, read-only.

Visual rules for every public page are in [DESIGN.md](DESIGN.md). This file covers where content goes and how to check it.

## Where content lives

| What | Where |
|---|---|
| Route list (`data-page` key, `<main>` class) | [components/cksi/route-map.ts](components/cksi/route-map.ts) |
| Page components | `components/cksi/pages/<name>.tsx` |
| App Router files | `app/<path>/page.tsx` |
| Title and description of landing, programme and press pages | `PUBLIC_PAGES` in [lib/public-seo.ts](lib/public-seo.ts) |
| Curated albums and stories | `CURATED_ALBUMS`, `CURATED_STORIES` in [components/cksi/designed-content.ts](components/cksi/designed-content.ts) |
| Pages kept out of search, with reasons | `EXCLUDED_ROUTES` in [lib/seo-registry.ts](lib/seo-registry.ts) |
| Photographs, films, illustrations | `public/cksi/` |

The sitemap, album and story metadata, the admin Traffic & SEO checks and the CI technical SEO test all read these registries. A page added to them is listed in the sitemap automatically.

## Add a page

1. Follow "Adding or changing a public page" in [DESIGN.md](DESIGN.md): the page component, the route-map entry, the `app/` file and its CSS.
2. Give it metadata:
   - If it should appear in search: add an entry to `PUBLIC_PAGES` and use `export const metadata = publicPageMetadata("/your/path")`.
   - If it should not: set `index: false` in its metadata and add the path to `EXCLUDED_ROUTES` with a reason.
3. Link to it from the directory ([components/cksi/pages/directory.tsx](components/cksi/pages/directory.tsx)) and wherever readers need it.

If you skip step 2, the technical SEO test fails and tells you which route is unclassified.

## Add an album

1. **Files.** Put photographs in `public/cksi/` in three sizes, using the existing names: `archive-<n>.jpg` (full), `medium-<n>.jpg` and `thumb-<n>.jpg`. Films go in as `<name>.mp4` with a `<name>.jpg` poster and a written description in the page.
2. **Component.** Write `components/cksi/pages/<key>.tsx`, modelled on an existing album such as `walk.tsx`.
3. **Registry.** Add an entry to `CURATED_ALBUMS`:
   - `key`: the URL segment, as in `/gallery/albums/<key>`.
   - `sourceSlug`: the old database slug if one exists; otherwise a unique value.
   - `title` and `description`.
   - `image`: a raster social preview from `public/cksi`.
   - `search`: lower-case search text.
   - `category`.
   - `Component`.
4. **Route map.** Add `"/gallery/albums/<key>"` to the route map.
5. **Gallery index.** Add the album card by hand in [components/cksi/pages/gallery.tsx](components/cksi/pages/gallery.tsx), and update `CURATED_ALBUM_TOTALS` (albums, frames, films) to match.

The `/gallery/albums/[key]` route, its metadata and its sitemap entry follow from the registry.

## Add a story

1. Write `components/cksi/pages/<key>.tsx`.
2. Add an entry to `CURATED_STORIES`, with the same fields as an album; stories are given the `article` type.
3. Add `"/blog/stories/<key>"` to the route map.
4. Optionally feature the story in [components/cksi/pages/stories.tsx](components/cksi/pages/stories.tsx).

`/blog` lists curated stories automatically and includes them in search and category filters.

## Check before opening a pull request

```bash
npm run typecheck
npm run lint
npm test -- tests/unit/lib/technical-seo.test.ts tests/unit/lib/sitemap.test.ts
npm run build
```

The technical SEO test server-renders every designed page, plus the header and footer. It fails on any of these:

- an internal link to a route that does not exist;
- a missing file under `public/`;
- a canonical URL that is shared or wrong;
- a missing title or description;
- an excluded page that is not noindex.

Then check the page at 375, 768, 1024 and 1440 px, with reduced motion, and with the keyboard only.

New files must be committed. Run `git status`, then stage each new component and each new file under `public/cksi/` by name. Never use `git add -A` or `git add .`: `design-review/` holds private Drive links and must stay out of Git.

## Historic database content

These pages are read-only and stay at their original URLs; [CONTENT_INVENTORY.md](CONTENT_INVENTORY.md) lists them:

- 3 gallery events at `/gallery/<slug>`;
- 2 blog posts at `/blog/<slug>`.

- **Do not delete** these rows, the `GalleryMedia` rows, Cloudinary objects or old migrations.
- **Corrections** (a typo, a wrong date) are made by an engineer with a reviewed, recorded SQL update, never from the browser. Ask CKSI first.
- **Replacing one with a designed page:** keep the original URL unless the two are proven duplicates (same event, date, title and media). Only then add a permanent redirect from the old URL to the designed page and leave just the designed URL in the sitemap. A similar slug is not proof; the walk's database record and its curated album disagree on the year.

## Withdraw content

Do this only when CKSI asks, for example after consent is withdrawn.

### A photograph or film in a designed page

1. Remove every reference from the page component, including other albums, the gallery index and preview images.
2. Delete the `archive-`, `medium-` and `thumb-` files, or the `.mp4` and its poster.
3. Run the technical SEO test; it reports any reference left behind.
4. Deploy. Vercel serves the new build at once. Social networks and search engines may keep old previews until they recrawl; request removal through their tools if needed.

### Media in a historic gallery event (Cloudinary)

1. Hide it with a reviewed update: `UPDATE "GalleryMedia" SET "isPublished" = false WHERE id = '<id>';`. The public readers stop showing it within 60 seconds, recount the event, and never use hidden media as a cover.
2. Leave the Cloudinary object unless CKSI asks for deletion. If they do, delete it in the Cloudinary console and invalidate its cached copies there. A hidden row keeps the record of what was published.

### A whole historic post or event

Set the post's `status` to `DRAFT`, or the event's `isPublished` to `false`, with a reviewed update. Within 60 seconds the page shows the not-found design with noindex and the post leaves the `/blog` listing, because those pages and reads are cached for 60 seconds. It leaves the sitemap within an hour, because sitemap reads are cached for an hour.
