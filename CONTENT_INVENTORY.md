# CKSI public content and API inventory

Work package 0 of [ADMIN_API_PLAN.md](ADMIN_API_PLAN.md). Recorded 2026-12-25 from
the `dev` working tree (commit `ad6fc70`) and from the live public site.

## How this inventory was built

| Source | What it gave | Limits |
|---|---|---|
| Repository: [route map](components/cksi/route-map.ts), [curated registry](components/cksi/designed-content.ts), [public SEO registry](lib/public-seo.ts), [sitemap](app/sitemap.ts), `app/**` | Every code-owned public route, its metadata and its local assets | — |
| Live site, public endpoints only: `https://cksi.org/api/gallery/events`, `/api/gallery/events/<slug>`, `/blog`, `/blog?page=2,3`, `/blog/<slug>` | Every **published** gallery event and blog post that production currently serves | Production runs an older release (its `/sitemap.xml` is 404). Drafts and unpublished events are, correctly, invisible here. |
| Production database | **Not used.** No authorised read-only credential or sanitised export was available. | Unpublished or hidden records are not listed. That does not change any action below, because only published URLs need protection. |

**Status: complete for published URLs; incomplete for unpublished database rows.**
Before any database reader is retired, an authorised read-only query (or a sanitised
export) should confirm that no further published rows exist. Use
`SELECT slug, "isPublished", "updatedAt" FROM "GalleryEvent"` and
`SELECT slug, status, "publishedAt" FROM "BlogPost"`, and never publish the export.

## 1. Code-owned public routes

All 31 routes in the route map render from repository code and assets under
`public/cksi/`. All 349 static `/cksi/...` references in `components/`, `app/`
and `lib/` resolve to a file, and all 356 files under `public/cksi/` are tracked
in Git (checked with a script on 2026-12-25).

| Route | Indexable | In sitemap before this work | Local assets referenced |
|---|---|---|---|
| `/`, `/about`, `/about/leadership`, `/about/faq`, `/work`, `/work/places`, `/programs`, `/gallery`, `/blog`, `/contact`, `/donate`, `/volunteer`, `/partnerships` | yes | yes | shared |
| `/press` | yes | **no** | shared |
| `/programs/genotype-testing`, `/genetic-counseling`, `/family-support`, `/campus-tour` | yes | **no** | shared |
| `/gallery/albums/walk` · `iwaya` · `unilag` · `igando` · `yaba` · `lasu` · `quiz` | yes | **no** | 56 · 51 · 56 · 53 · 54 · 47 · 27 files |
| `/blog/stories/screening-story` · `families-story` | yes | **no** | 4 · 3 files |
| `/donate/success`, `/donate/demo`, `/directory`, `/directory/error` | no (`noindex`) | no | shared |

Action: keep all of them. Package 3 adds the 13 missing indexable routes to the
sitemap from the shared registries.

## 2. Database-backed published URLs

These are reachable today at `/gallery/<slug>` and `/blog/<slug>`. The new public
listings hide them because their slug equals a curated entry's `sourceSlug`, but
their detail pages still resolve.

| URL | Live record | Curated counterpart | Duplicate proven? | Action |
|---|---|---|---|---|
| `/gallery/red-umbrella-walk-2025` | "Red Umbrella Walk 2025", eventDate **2025-06-21**, 6 images on Cloudinary | `/gallery/albums/walk`: "On **22 June 2024**…", 17 local frames | **No.** The dates differ by a year and the media sets differ. | Keep original path and reader. Ask CKSI which date is correct before any redirect. |
| `/gallery/unilag-free-genotype-testing` | eventDate null, 12 images on Cloudinary | `/gallery/albums/unilag`, local frames | No: no date to compare, and the media were not compared frame by frame. | Keep path and reader. |
| `/gallery/iwaya-genotype-testing` | eventDate 2025-05-25, 4 images on Cloudinary | `/gallery/albums/iwaya`: "25 May 2025" | Date matches; media not yet compared. | Keep path and reader. This is the likeliest candidate for a later permanent redirect after a media check. |
| `/blog/building-stronger-families-our-fight-against-sickle-cell` | Title "Building Stronger Families: Our Fight Against Sickle Cell", published 2025-12-01 | `/blog/stories/families-story` "Back in class" | No: different title and text. | Keep path and reader. |
| `/blog/bridging-the-gap-cksi-brings-critical-genetic-testing-to-iwaya-community` | Title "Bridging the Gap…", published 2025-12-01 | `/blog/stories/screening-story` "What happens after a genotype test?" | No: different title and text. | Keep path and reader. |

Asset dependencies: each record references Cloudinary images under
`res.cloudinary.com/<cloud>/image/upload/.../cksi/events/<eventId>/...` (events)
or post images (2 Cloudinary references per post). A sampled image returned
`200 image/jpeg`, `cache-control: public, no-transform, immutable, max-age=2592000`,
`access-control-allow-origin: *`, `x-content-type-options: nosniff`. No published
event contains video, so video playback could not be checked against real data.

**Defect found:** the live list API reports `imageCount: 1, videoCount: 0` for
every event (for example UNILAG: `mediaCount 12`, `imageCount 1`), because it
counts the single preview row. Package 3 fixes this (plan §3.4).

No historic URL is redirected by this work. Every database reader stays.

## 3. API surfaces and callers

| Surface | In-repo callers | Tests | Plan disposition |
|---|---|---|---|
| `/api/admin/stats/{blog,gallery,programs,donations}` | `app/admin/page.tsx` only | authorization inventory | Replace with server overview service, then remove |
| `/api/hero`, `/api/hero/[id]`, `/api/homepage`, `/api/homepage/[id]` | `app/admin/homepage/page.tsx` only; the public homepage does not read them | authorization inventory | Retire with the homepage editor |
| `/api/admin/gallery/events/**` | `app/admin/gallery/**` only | authorization inventory | Retire with the gallery editor |
| `/api/storage/cloudinary/upload` | `app/admin/gallery/events/[id]/upload`, `app/admin/media`, `components/blog/tiptap-editor.tsx` | authorization inventory, route test | Retire with the editors; Cloudinary objects are **not** deleted |
| `actions/blog.ts` | `components/blog/blog-form.tsx`, `components/blog/post-actions.tsx` | auth-helpers test | Retire with the blog editor |
| `/api/gallery/events`, `/api/gallery/events/[slug]` | `lib/gallery.ts` (public server reads over HTTP) | — | Conditional: keep; public reads move to a shared server function |
| `/api/volunteer/metrics` | `app/admin/volunteers/page.tsx` | authorization inventory | Keep |
| `/api/donations/list` | `app/admin/donations/page.tsx` | route test, inventory | Improve |
| `/api/donations/export` | none (the export button was not wired) | route test, inventory | Improve and wire |
| `/api/donations/{create,verify}`, `/api/webhooks/paystack` | none in repo (legacy, disabled checkout) | containment tests | Preserve compatibility |
| `/api/contact` | contact and partnership forms | Sheets route tests | Adapt |
| `/api/newsletter` | `components/newsletter-signup-form.tsx` (on `/directory`) | Sheets route tests | Keep; fix source attribution |

External callers: none can be checked from the repository. Provider callbacks go to
`/api/webhooks/bachs` and `/api/webhooks/paystack`, which stay unchanged. Monitoring
and scheduler use: **no scheduler is configured in the repository** (no
`vercel.json` or cron workflow), so the job endpoints run only after a response
(`after()`) or when called by hand.

## 4. Integrations

| Integration | Evidence in repository | Verified working? |
|---|---|---|
| PostgreSQL (Neon) | `DATABASE_URL`, `DIRECT_URL` | Not checked against production (by design) |
| SMTP (Brevo) | `EMAIL_SERVER_*`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Not checked; no real mail sent |
| Bachs card payments | `BACHS_*` | Not checked; no live calls |
| Google Sheets (contact, newsletter) | `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, sheet ids | Not checked |
| GTM / GA4 | `NEXT_PUBLIC_GTM_ID`, `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY` names present | **Unknown.** No evidence that the container forwards to the GA4 property, or that the service account can read it. |
| Search Console | none | Not configured |
| Scheduler | none | Not configured |

## 5. Baseline (before any change)

Run on 2026-12-25 against a local disposable PostgreSQL 18 database
(`cksi_adminplan_test`), never against a shared or production database.

| Gate | Result |
|---|---|
| `npm run db:generate` | pass |
| `npm run db:test:deploy` | pass (2 migrations) |
| `npm run typecheck` | pass |
| `npm run lint` | pass: 0 errors, 53 existing warnings |
| `npm run test:coverage` | pass: 36 files, 432 tests, lines 52.06% |
| `npm run build` | pass: 71 pages |
| Public screenshots | 32 routes × desktop 1440 px and mobile 390 px, all HTTP 200 |

Existing issues, recorded separately from this work:

- Missing `/blog/<slug>` and `/gallery/<slug>` records return HTTP 200 with a
  "Not Found" title and `noindex` (soft 404).
- `lib/gallery.ts` reads the site's own public API over HTTP using
  `NEXT_PUBLIC_SITE_URL`, so builds and local servers read production's API.
  Errors become `[]`, so an outage looks like "no events".
- The admin dashboard substitutes invented demo figures when its requests fail.
- `/api/donations/list` reports `total_raised` by adding the float `amount` of
  every completed donation, mixing NGN and USD.
- The donate form tells a donor who returns with `?cancelled=1` that they "were
  not charged". The browser cannot prove that.
- The newsletter form on `/directory` reports its source as `footer`.
