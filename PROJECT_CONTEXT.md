# CKSI Project Context

> Analytics update: the public site uses consent-gated Google Tag Manager via
> `NEXT_PUBLIC_GTM_ID`, replacing the direct GA loader. See [ANALYTICS.md](ANALYTICS.md)
> for container configuration and privacy exclusions.

> Public SEO update: production canonicals now use `https://cksi.org`; public
> metadata, structured data and the served sitemap/robots endpoints are described
> in [SEO.md](SEO.md). Admin/auth page files remain unchanged. Some historical
> observations below predate the remediation work.

> UI update (2026-12-25): the public site now uses the illustrated editorial
> design in `components/cksi/`, described in [DESIGN.md](DESIGN.md). The old
> Tailwind public components, `data/` placeholder content and old leadership
> images were removed. Frontend sections below were refreshed on that date;
> backend sections still reflect the 2026-06-23 analysis unless noted.

## Document Metadata

| Field | Value |
|---|---|
| Analysis date | 2026-06-23 |
| Repository root | `cksi/` |
| Git branch | `dev` |
| Commit | `8e79872e72cc09b8ebeb0f2aee20c3d1c7d26af2` |
| Working tree | Pre-existing/user-owned changes preserved: `components/layout/header/navbar.tsx`, `prisma/schema.prisma`, and untracked planning/context documents. BE-0001 adds the Vitest toolchain, test environment/docs, sample tests, and a test-only GitHub Actions workflow. BE-0002 adds reusable `tests/helpers` auth/request/assertion utilities plus route tests for admin auth and validation paths. BE-0003 adds reusable provider fixtures and focused Paystack, Cloudinary, and Google Sheets tests. |
| Frontend refresh | 2026-12-25 at commit `19717b4` plus the uncommitted working tree on `dev`. The public UI was replaced; `components/layout/header/navbar.tsx` mentioned above no longer exists. |
| Package manager | npm, lockfile [`package-lock.json`](package-lock.json) |
| Framework | Next.js 15.2.8, React/React DOM 19.2.0, TypeScript 5 |
| Database tooling | Prisma 5.22.0, PostgreSQL |
| Commands run | `pnpm test tests/unit/helpers/backend-test-helpers.test.ts tests/integration/app/api/donations/list/route.test.ts tests/integration/app/api/volunteer/route.test.ts`; `pnpm test tests/unit/lib/paystack.test.ts tests/integration/app/api/webhooks/paystack/route.test.ts tests/integration/app/api/storage/cloudinary/upload/route.test.ts tests/integration/app/api/google-sheets-routes.test.ts`; `pnpm test`; `CI=1 pnpm test`; `pnpm test:coverage`; `pnpm exec tsc --noEmit --pretty false -p tsconfig.test.json`; `pnpm exec tsc --noEmit --pretty false --incremental false`; `CI=1 pnpm lint`; `pnpm build` |
| Scope exclusions | `node_modules/`, `.next/`, generated Prisma client code, caches, and binary contents were not analyzed line by line. Public binary assets were inspected only for type, dimensions, and size. No `.env` values were read into this document. |

Status labels used below:

- **Confirmed:** directly established from executable code, configuration, or command output.
- **Inferred:** strongly suggested by repository evidence but not explicitly configured.
- **Needs verification:** depends on deployment/provider state or information not present in the repository.

## Executive Summary

**Confirmed:** CKSI is a coupled public website and content-administration application for Couples and Kids Social Initiatives. Public capabilities include organizational information, programs/work pages, a searchable blog, gallery pages, volunteer applications, donations through Paystack, and newsletter/contact surfaces. Administrators can manage blog posts, gallery events/media, homepage records, donation records, volunteer review, and a media library.

The application uses the Next.js App Router as both frontend and backend. Server Components perform several direct Prisma reads, Client Components call route handlers with `fetch`, server actions mutate blog data, and route handlers integrate PostgreSQL, Paystack, Cloudinary, and Google Sheets. This is a working full-stack monolith, but its backend layering is inconsistent: direct Prisma access, service classes, query helpers, and provider calls coexist. Two Prisma singleton modules are active.

The codebase is at prototype-to-early-production maturity. Strong foundations include Prisma relations, NextAuth credentials/JWT sessions, Zod validation in volunteer and blog flows, Paystack webhook signature verification, a bespoke responsive public design system ([`DESIGN.md`](DESIGN.md)), shadcn/Radix primitives in the admin area, and some caching/rate limiting. Highest-risk constraints are:

1. Payment verification does not bind Paystack reference, amount, currency, and donor identity to the local donation.
2. Several private or mutating APIs have no server-side admin guard.
3. Upload limits/type checks are client-only and uploads can leave Cloudinary/PostgreSQL inconsistent.
4. Predictable admin credentials remain in scripts.
5. Type checking fails, lint is not configured, broad backend coverage is still absent, and builds skip type/lint validation. BE-0001 now supplies a safe Vitest runner, sample service/environment tests, and test-only CI execution, BE-0002 adds reusable auth fixtures and request/assertion helpers, and BE-0003 adds shared provider fixtures plus focused Paystack, Cloudinary, and Google Sheets coverage.
6. Logs, metrics, and rate limits are process-local and unreliable under serverless scaling.
7. The public homepage does not consume the database-backed homepage/hero records managed by the admin UI.

Future work must follow [`RULES.md`](RULES.md) and the target flow in [`BACKEND_FIX_EPICS.md`](BACKEND_FIX_EPICS.md): route/action → authorization → Zod validation → domain service → one Prisma/provider adapter → typed response → durable telemetry.

## Product Purpose and User Roles

| Actor | Confirmed capabilities | Boundaries and gaps |
|---|---|---|
| Public visitor | Browse informational pages, blog, gallery, and static program/work content | No account is required. Some routes show fallback/demo content when backend reads fail, masking outages. |
| Donor | Card gift through Bachs checkout (`/api/donations/checkout`) or a naira bank transfer with a transfer notice (`/api/donations/transfer-notification`) | The public form was rebuilt with the new UI. Card checkout is shown only when Bachs is configured; bank details come from `lib/donations/bank-details.ts`. Backend reconciliation details are in [`REMEDIATION_PLAN.md`](REMEDIATION_PLAN.md). |
| Volunteer applicant | Submit personal/contact data and volunteering preferences | Server Zod validation and a 24-hour duplicate check exist. No confirmation email is implemented. |
| Contact submitter | Fill the contact form on `/contact` | The form posts to `/api/contact` and shows a success or error state. |
| Newsletter subscriber | Submit an email through `NewsletterSignupForm` | The form posts to `/api/newsletter`. It is currently mounted only on `/directory`, not in the site footer. |
| Partnership submitter | Fill the partnership form on `/partnerships` | The form posts to `/api/contact` (partnership subject); there is no separate partnership store. |
| Administrator | Credentials login; blog/gallery/homepage/donation/volunteer management | Middleware protects `/admin/**` pages. API authorization is route-by-route and incomplete. |
| Paystack | Sends signed webhook events; serves verification API and Inline checkout | Webhook signature is verified, but event processing is not durably idempotent. |
| Cloudinary | Stores images/videos and returns media metadata | Upload and DB finalization are two independent steps; cleanup is incomplete. |
| Google Sheets | Receives contact/newsletter rows through service-account auth | Formula injection, timeout, and retry controls are missing. |
| Scheduled/background actor | None confirmed | No cron configuration, queue, worker, or scheduled endpoint exists. Stale donation and media cleanup jobs are planned only. |

## Technology Stack

Versions below use installed lockfile versions where material.

| Layer | Technology/package | Version | Purpose | Configuration/evidence |
|---|---|---:|---|---|
| Framework | Next.js | 15.2.8 | App Router, route handlers, server actions, build/runtime | [`package.json`](package.json), [`next.config.mjs`](next.config.mjs) |
| UI runtime | React / React DOM | 19.2.0 | Server and Client Components | [`package-lock.json`](package-lock.json) |
| Language | TypeScript | 5.x | Strict typed application code | [`tsconfig.json`](tsconfig.json) |
| Public styling | Scoped global stylesheet | project code | Public site design system, ported from the approved HTML prototype | [`components/cksi/site.css`](components/cksi/site.css), [`DESIGN.md`](DESIGN.md) |
| Admin styling | Tailwind CSS | 3.4.18 installed | Admin utilities, `cksi` tokens and shadcn variables; has no visible effect inside the public shell | [`tailwind.config.ts`](tailwind.config.ts), [`app/globals.css`](app/globals.css) |
| UI primitives | shadcn/ui + Radix | mixed pinned versions | Admin dialogs, tables, selects, menus; many generated primitives are unused | [`components/ui/`](components/ui), [`components.json`](components.json) |
| Icons | Lucide | 0.454.0 installed | Inline Lucide SVG markup on public pages; `lucide-react` in admin | [`components/cksi/icons.tsx`](components/cksi/icons.tsx) |
| Motion | CSS transitions + `site-effects.tsx`; Framer Motion | 12.23.25 installed | Public motion is CSS plus small DOM effects; Framer Motion remains only in [`app/loading.tsx`](app/loading.tsx) | [`components/cksi/site-effects.tsx`](components/cksi/site-effects.tsx) |
| Forms | Controlled React state; React Hook Form | 7.67.0 installed | Public forms use controlled React state; the volunteer form validates with the shared Zod schema. React Hook Form remains in the admin blog form | [`components/volunteer/volunteer-form.tsx`](components/volunteer/volunteer-form.tsx), [`components/blog/blog-form.tsx`](components/blog/blog-form.tsx) |
| Validation | Zod | 3.25.76 installed | Auth, volunteer, blog schemas; partial shared schemas | [`lib/validations/volunteer.ts`](lib/validations/volunteer.ts), [`utils/validation.ts`](utils/validation.ts) |
| Database | PostgreSQL + Prisma | Prisma 5.22.0 | Relational persistence and queries | [`prisma/schema.prisma`](prisma/schema.prisma) |
| Auth | NextAuth credentials + bcryptjs | NextAuth 4.24.13 | Admin login, JWT session, role propagation | [`lib/auth.ts`](lib/auth.ts), [`middleware.ts`](middleware.ts) |
| Rich text | Tiptap | 3.11.1 | Blog authoring | [`components/blog/tiptap-editor.tsx`](components/blog/tiptap-editor.tsx) |
| Media | Cloudinary | SDK 2.8.0 installed | Image/video storage, transformations, deletion | [`lib/cloudinary.ts`](lib/cloudinary.ts), upload routes/components |
| Payments | Bachs card checkout; direct bank transfer; legacy Paystack routes | external | Public donation form uses Bachs and transfer notices; Paystack routes remain under `app/api/` | [`components/donate/donate-form.tsx`](components/donate/donate-form.tsx), [`lib/payments/`](lib/payments), [`app/api/webhooks/`](app/api/webhooks) |
| Forms storage | Google Sheets API | googleapis 171.4.0 | Contact/newsletter row append | contact/newsletter routes |
| Analytics | Google Tag Manager, consent-gated | `@next/third-parties` 16.0.6 installed | Loaded by `CookieProvider` only after analytics consent | [`components/cookies/CookieProvider.tsx`](components/cookies/CookieProvider.tsx), [`ANALYTICS.md`](ANALYTICS.md) |
| Client global state | Zustand | 5.0.9 installed | Global alert-dialog store only | [`hooks/use-alert-dialog.tsx`](hooks/use-alert-dialog.tsx) |
| Monitoring | Custom in-memory logger/metrics | project code | Console logging, health, counters | [`lib/monitoring/`](lib/monitoring) |
| Rate limiting | In-memory `Map`; Upstash packages unused | project code | Per-process request limits | [`lib/monitoring/middleware.ts`](lib/monitoring/middleware.ts) |
| Testing | Vitest + V8 coverage | 4.1.9 | Node unit/integration runner, guarded test environment, coverage | [`vitest.config.ts`](vitest.config.ts), [`tests/`](tests), [`TESTING.md`](TESTING.md) |

## Repository Map

| Path | Role and notable conventions |
|---|---|
| [`app/`](app) | App Router pages, layouts, boundaries, route handlers. Public and admin UI live together. |
| [`app/api/`](app/api) | HTTP backend. Resource-style and action-style paths coexist. Protection is not inherited from folder names. |
| [`actions/`](actions) | Next.js server actions; currently blog create/update/delete only. |
| [`components/cksi/`](components/cksi) | Public design system: shell header/footer, `site.css`, route map, page components under `pages/`, curated album/story registry, and DB-record templates (`ArticleLayout`, `EventLayout`). See [`DESIGN.md`](DESIGN.md). |
| [`components/`](components) | Feature components that the public pages slot in (contact, partnership, volunteer and donation forms; cookies; SEO; analytics) and admin components, plus a large shadcn/Radix primitive set. |
| [`components/layout/main-layout.tsx`](components/layout/main-layout.tsx) | Chooses the public `.cksi-site` shell or the bare admin wrapper by pathname. |
| [`hooks/`](hooks) | Alert, cookie, mobile, and toast hooks. `hooks/use-mobile.tsx` duplicates `components/ui/use-mobile.tsx`; neither is imported. |
| [`lib/`](lib) | Auth, provider adapters, monitoring, utilities, validation, and backend services. |
| [`lib/db/`](lib/db) | Domain-like service classes using `lib/db/index.ts`; many live routes instead use `lib/prisma.ts` directly. |
| [`types/`](types) | Shared interfaces/enums and NextAuth augmentation. Several manually duplicated database types currently produce type errors. |
| [`utils/`](utils) | Shared Zod schemas; overlaps conceptually with `lib/validations/`. |
| [`prisma/`](prisma) | Schema and seed scripts. No tracked `prisma/migrations/` directory exists. |
| [`scripts/`](scripts) | Admin provisioning/checking and historical Supabase-to-Neon migration/export utilities. Several are unsafe/legacy. |
| [`tests/`](tests) | Vitest setup, reusable `tests/helpers/` auth/request/assertion/provider utilities, and unit/integration route tests. `tests/setup/environment.ts` strips runtime credentials, maps only test database URLs, and blocks unmocked HTTP. |
| [`.github/workflows/backend-tests.yml`](.github/workflows/backend-tests.yml) | Test-only CI workflow for pushes and pull requests; the broader BE-0004 quality gate is not implemented. |
| [`public/`](public) | CKSI logo, `placeholder.svg`, and [`public/cksi/`](public/cksi): self-hosted fonts, eight illustrations, archive photographs in three sizes and four short films (about 64 MB). |
| `design-review/`, `design-review-v2/` | Approved prototype, mockups and review notes. Git-ignored; `design-review/Media-selection.csv` contains private Drive links and must not be committed. |
| Root Markdown | Engineering rules, backend audit/fix backlog, setup/design notes. Documentation includes stale Supabase/NITHUB references. |

Duplicated/legacy paths to avoid copying:

- `lib/prisma.ts` and `lib/db/index.ts` are competing Prisma clients.
- `lib/db/donations.ts` and donation route logic overlap (`lib/db-queries.ts` has been removed).
- `hooks/use-toast.ts` and the Sonner `Toast` in `components/ui/toast.tsx` coexist in admin code; the Radix-style `Toaster` and `components/ui/use-toast.ts` were removed.
- Tailwind classes and `components/ui/` primitives do not belong on public pages; the public shell resets them. Use `site.css` classes, or `LegacySlot` as a last resort.
- `utils/validation.ts` and `lib/validations/` split schemas.
- Supabase setup/migration material remains although runtime persistence is Prisma/PostgreSQL.

## Runtime and Deployment Model

**Confirmed:** Next.js App Router renders Server Components by default; files marked `"use client"` own state, effects, browser APIs, or event handlers. [`app/layout.tsx`](app/layout.tsx) mounts session, cookie, theme, analytics, alert, and toast providers. [`components/layout/main-layout.tsx`](components/layout/main-layout.tsx) uses `usePathname`: public routes render inside `<div class="cksi-site" data-page="…">` with the CKSI header and footer, and admin routes render bare so `app/admin/layout.tsx` supplies its own shell.

Server rendering patterns:

- Public blog pages query Prisma directly as Server Components.
- `/gallery` and `/gallery/[slug]` read events through cached helpers in [`lib/gallery.ts`](lib/gallery.ts). The homepage no longer reads gallery events.
- Curated albums and stories (`/gallery/albums/[key]`, `/blog/stories/[key]`) are static pages generated from `components/cksi/designed-content.ts`.
- Many admin pages are Client Components that fetch internal APIs after mount.
- Blog writes use server actions and `revalidatePath`.
- Route handlers use the Node runtime implicitly; upload and crypto code rely on Node APIs.

Caching/rendering:

- `/api/gallery/events` exports `revalidate = 60`.
- `getGalleryEvents` and `getGalleryEvent` use `React.cache` plus `fetch(..., { next: { revalidate: 60 } })`.
- The build classified `/`, `/work`, and `/api/gallery/events` with one-minute revalidation.
- Donation lists force dynamic rendering.
- Blog pages are server-rendered on demand.
- Most browser fetches have no explicit cache, retry, or deduplication policy.

Database connections:

- [`lib/prisma.ts`](lib/prisma.ts) and [`lib/db/index.ts`](lib/db/index.ts) can each instantiate a Prisma client/pool.
- `DATABASE_URL` is used for runtime; the current working schema also requires `DIRECT_URL`.
- **Inferred:** comments and admin copy indicate Neon and Vercel/serverless deployment, but no `vercel.json` or deployment workflow confirms the provider.
- Multi-instance/serverless implications: process-local logs, metrics, and rate limits are fragmented and reset on cold start/redeployment.

Images:

- Public pages use plain `<img>` elements with explicit `width`, `height` and `alt`, served from `public/cksi/`. `next/image` remains only in admin gallery/media pages. [`next.config.mjs`](next.config.mjs) sets `images.unoptimized: true`.
- Cloudinary is an allowed remote host.

## Application Route Map

### Public pages

Every public page renders inside the `.cksi-site` shell. Page markup lives in `components/cksi/pages/`; the `app/` file sets metadata and passes in forms or database records.

| Route | Purpose | Data/rendering | File |
|---|---|---|---|
| `/` | Homepage with rotating portrait hero | Static designed content plus Organization structured data | [`app/page.tsx`](app/page.tsx) |
| `/about` | Organisation story | Static | [`app/(about)/about/page.tsx`](<app/(about)/about/page.tsx>) |
| `/about/leadership` | Staff and board | Static; portraits from `public/cksi/` | [`app/(about)/about/leadership/page.tsx`](<app/(about)/about/leadership/page.tsx>) |
| `/about/faq` | FAQ | Static | [`app/(about)/about/faq/page.tsx`](<app/(about)/about/faq/page.tsx>) |
| `/work`, `/work/places` | Work overview and places served | Static | [`app/work/`](app/work) |
| `/programs` | Programme overview | Static | [`app/programs/page.tsx`](app/programs/page.tsx) |
| `/programs/genotype-testing`, `/genetic-counseling`, `/family-support`, `/campus-tour` | Programme pages | Static | [`app/programs/`](app/programs) |
| `/press` | Press coverage | Static | [`app/press/page.tsx`](app/press/page.tsx) |
| `/blog` | Stories index with search, category and pagination | Server Prisma query of published posts, merged with curated stories (deduped by source slug); URL query state | [`app/blog/page.tsx`](app/blog/page.tsx) |
| `/blog/[slug]` | Database article | Server Prisma query; sanitized HTML in `ArticleLayout` | [`app/blog/[slug]/page.tsx`](app/blog/[slug]/page.tsx) |
| `/blog/stories/[key]` | Curated story (2) | Static, `generateStaticParams`, `dynamicParams = false` | [`app/blog/stories/[key]/page.tsx`](app/blog/stories/[key]/page.tsx) |
| `/gallery` | Event gallery | Curated albums plus published DB events from `getGalleryEvents` (deduped by source slug) | [`app/gallery/page.tsx`](app/gallery/page.tsx) |
| `/gallery/[slug]` | Database event album | Cached gallery helper; `EventLayout` | [`app/gallery/[slug]/page.tsx`](app/gallery/[slug]/page.tsx) |
| `/gallery/albums/[key]` | Curated album (7) | Static, `generateStaticParams`, `dynamicParams = false` | [`app/gallery/albums/[key]/page.tsx`](app/gallery/albums/[key]/page.tsx) |
| `/contact` | Contact | `ContactForm` → `/api/contact` | [`app/contact/page.tsx`](app/contact/page.tsx) |
| `/partnerships` | Partnership enquiries | `PartnershipForm` → `/api/contact` | [`app/partnerships/page.tsx`](app/partnerships/page.tsx) |
| `/volunteer` | Volunteer application | `VolunteerForm` → `/api/volunteer` | [`app/volunteer/page.tsx`](app/volunteer/page.tsx) |
| `/donate` | Donation | `DonateForm` → `/api/donations/checkout` or `/api/donations/transfer-notification`; bank details and Bachs availability read on the server | [`app/donate/page.tsx`](app/donate/page.tsx) |
| `/donate/success` | Post-payment status | Client polls `/api/donations/status` with a stored status token; `noindex` | [`app/donate/success/page.tsx`](app/donate/success/page.tsx) |
| `/donate/demo` | Simulated donation preview from the design review | Local state only; `noindex` | [`app/donate/demo/page.tsx`](app/donate/demo/page.tsx) |
| `/directory` | "All pages" index linked from the footer; hosts cookie settings and the newsletter form | Static; `noindex` | [`app/directory/page.tsx`](app/directory/page.tsx) |
| `/directory/error` | Preview of the error page | Static; `noindex` | [`app/directory/error/page.tsx`](app/directory/error/page.tsx) |

`app/not-found.tsx` and `app/error.tsx` render designed pages and set `data-page` through `DataPage`. `app/loading.tsx` still uses the old Tailwind/Framer Motion design (see CTX-019).

### Admin pages

Updated 2026-12-25 for [ADMIN_API_PLAN.md](ADMIN_API_PLAN.md); details in [ADMIN_API_IMPLEMENTATION.md](ADMIN_API_IMPLEMENTATION.md). All `/admin/:path*` requests are matched by [`middleware.ts`](middleware.ts). Every admin page is a server component that calls `requireAdminAuth()`; server actions call `requireAdminForAction()` ([`lib/admin/actions.ts`](lib/admin/actions.ts)) and record an `AdminAuditEvent`.

| Route | Purpose | Main backend |
|---|---|---|
| `/admin/login` | Credentials login | NextAuth `signIn("credentials")` |
| `/admin` | Overview: outstanding work, then giving, applications, enquiries and search summary for 7/28/90 Lagos days | [`lib/admin/overview.ts`](lib/admin/overview.ts), [`lib/admin/donation-reporting.ts`](lib/admin/donation-reporting.ts), Search Console reader |
| `/admin/inbox`, `/admin/inbox/[id]` | Enquiries from the contact and partnership forms; status changes | [`lib/admin/inbox.ts`](lib/admin/inbox.ts) |
| `/admin/volunteers` | Applications, status, search, export | Server wrapper + `VolunteersManager`; volunteer APIs |
| `/admin/donations` | Transactions: filters, per-currency totals, pagination, CSV export | Shared donation reporting |
| `/admin/donations/transfers` | Bank transfer notices: confirm or reject | Transfer APIs |
| `/admin/donations/receipts` | Receipt outbox; retry failed receipts | [`lib/admin/receipts.ts`](lib/admin/receipts.ts) |
| `/admin/insights` | Traffic & SEO: Search Console, GA4, completions, technical SEO checks | [`lib/insights/`](lib/insights), [`lib/seo-registry.ts`](lib/seo-registry.ts) |
| `/admin/settings` | Staff alert mailbox, failed emails, test alert, service readiness | [`lib/admin/operations.ts`](lib/admin/operations.ts) |

The blog, gallery, media and homepage editors were removed. Their URLs redirect (307) to `/admin?notice=publishing` ([`next.config.mjs`](next.config.mjs)); public content is published in code ([PUBLISHING.md](PUBLISHING.md)).

### Public APIs

| Method/path | Purpose | Validation | Data/provider | File |
|---|---|---|---|---|
| `GET/POST /api/auth/[...nextauth]` | NextAuth protocol/login | Login Zod inside credentials provider | User + JWT | [`app/api/auth/[...nextauth]/route.ts`](app/api/auth/[...nextauth]/route.ts) |
| `POST /api/contact` | Contact and partnership intake | Shared Zod schema (topic, source, submission key) | Google Sheets by default; PostgreSQL `Enquiry` plus queued emails when `CONTACT_INTAKE_MODE=inbox` | [`app/api/contact/route.ts`](app/api/contact/route.ts) |
| `POST /api/newsletter` | Append subscriber row | Manual email/source allowlist | Google Sheets | [`app/api/newsletter/route.ts`](app/api/newsletter/route.ts) |
| `POST /api/donations/create` | Create pending donation | Manual amount/email; ingest-time encoding | Donation | [`app/api/donations/create/route.ts`](app/api/donations/create/route.ts) |
| `POST /api/donations/verify` | Verify Paystack result/update status | Presence only | Donation + Paystack | [`app/api/donations/verify/route.ts`](app/api/donations/verify/route.ts) |
| `GET /api/gallery/events` | Published event summaries with counts by media type | None | Shared reader [`lib/gallery-data.ts`](lib/gallery-data.ts) | [`app/api/gallery/events/route.ts`](app/api/gallery/events/route.ts) |
| `GET /api/gallery/events/[slug]` | Published event detail; 404 absent, 500 unavailable | Slug used as a lookup key | Shared reader | [`app/api/gallery/events/[slug]/route.ts`](app/api/gallery/events/[slug]/route.ts) |
| `POST /api/volunteer` | Create application and queue its acknowledgement and staff alert | Shared Zod + duplicate lookup | Volunteer, NotificationDelivery | [`app/api/volunteer/route.ts`](app/api/volunteer/route.ts) |
| `GET/PATCH/DELETE /api/volunteer/[id]` | Read/review/delete applicant | Status-only manual check on PATCH | Volunteer | [`app/api/volunteer/[id]/route.ts`](app/api/volunteer/[id]/route.ts); **authorization/PII gap** |
| `GET /api/volunteer/metrics` | Counts/recent applicants | Unbounded `days` parsing | Volunteer | [`app/api/volunteer/metrics/route.ts`](app/api/volunteer/metrics/route.ts); **authorization/PII gap** |

### Protected APIs

| Method/path | Guard | Side effects/response | Known issue |
|---|---|---|---|
| `GET /api/donations/list` | `requireAdminAuthAPI` | Validated filters; pages of 20; `meta.confirmedTotals[]` per currency and `needsReconciliation` | — |
| `GET /api/donations/export` | `requireAdminAuthAPI` | CSV with the shared filter, inclusive Lagos dates, max 5,000 rows; `no-store`; audited | — |
| `GET /api/volunteer` | `requireAdminAuthAPI` | Filtered/paginated applicant list | Filter/page bounds absent |
| `GET/POST /api/admin/jobs/send-notifications` | Cron secret or admin | Sends queued enquiry and volunteer emails | Needs a schedule (see SETUP.md) |
| `GET/POST /api/admin/jobs/send-receipts`, `/reconcile-payments` | Cron secret or admin | Receipts; card payment recovery | Needs a schedule (see SETUP.md) |

Removed 2026-12-25: `/api/admin/gallery/events/**`, `/api/storage/cloudinary/upload`, `/api/hero{,/[id]}`, `/api/homepage{,/[id]}` and `/api/admin/stats/*`. Their only callers were the retired editors and the old dashboard.

`GET /api/admin/health` and `GET /api/admin/metrics` are named administrative but have **no auth guard**.

### Webhooks

| Method/path | Trust mechanism | Events | Persistence |
|---|---|---|---|
| `POST /api/webhooks/paystack` | HMAC-SHA512 of raw body using Paystack secret | `charge.success`, `charge.failed`, subscription/invoice events | Donation status updates; subscription events are log-only. Handler-level DB failures are swallowed. |

### Server actions

All call `requireAdminForAction()` and record an `AdminAuditEvent`. `actions/blog.ts` was removed with the blog editor.

| Action | Side effects | File |
|---|---|---|
| `retryReceiptAction` | Re-queues a failed receipt | [`app/admin/donations/receipts/actions.ts`](app/admin/donations/receipts/actions.ts) |
| `setEnquiryStatusAction` | New / in progress / resolved | [`app/admin/inbox/actions.ts`](app/admin/inbox/actions.ts) |
| `selectAlertRecipientAction`, `retryNotificationAction`, `sendTestAlertAction` | Alert mailbox label, failed-email retry, test alert to the selected approved mailbox | [`app/admin/settings/actions.ts`](app/admin/settings/actions.ts) |

## Frontend Architecture

Layout hierarchy:

```text
app/layout.tsx
  SessionProvider
  CookieProvider
    CookieConsentManager (banner + preferences)
    GoogleTagManager (after analytics consent)
  ThemeProvider
  MainLayout
    public: div.cksi-site[data-page]
              SiteHeader -> main#main(.inside) -> SiteFooter
              SiteEffects
    admin:  bare wrapper; app/admin/layout.tsx supplies sidebar/top bar/main
  GlobalAlertDialog
  Sonner Toast
```

Key boundaries and composition:

- Designed pages in [`components/cksi/pages/`](components/cksi/pages) are Server Components with no client state. The `app/` route file adds metadata, structured data, database reads and form slots.
- Public behaviour (navigation menus, homepage hero rotation, gallery viewer, film playback, reveal effects) lives in [`components/cksi/site-effects.tsx`](components/cksi/site-effects.tsx). `SiteEffects` binds the shell and `PageEffects` binds page content; both re-bind on route change and tear down listeners through an `AbortSignal`.
- Interactive forms are Client Components in `components/contact`, `components/partnerships`, `components/volunteer` and `components/donate`, passed to pages through a `formSlot` prop. They use `site.css` class names.
- [`components/cksi/route-map.ts`](components/cksi/route-map.ts) maps each pathname to a `data-page` key (which selects page-specific CSS) and a `<main>` class. Unknown `/blog/<slug>` and `/gallery/<slug>` paths map to the article and event templates; anything else maps to `404`.
- Curated albums and stories are registered in [`components/cksi/designed-content.ts`](components/cksi/designed-content.ts). Each entry carries the slug the original site used, so `/gallery` and `/blog` hide duplicate database copies.
- Admin navigation is embedded in [`app/admin/layout.tsx`](app/admin/layout.tsx).
- SEO: `publicPageMetadata()` and `PUBLIC_PAGES` in [`lib/public-seo.ts`](lib/public-seo.ts) cover the main public routes and feed `app/sitemap.ts`; other designed pages call `generateMetadata` from `lib/seo.ts`. See [`SEO.md`](SEO.md).

Known frontend inconsistencies:

- Public homepage content is hard-coded and does not use the admin-managed `HomepageContent`/`HeroCarousel` records (CTX-010).
- `/programs` and the programme pages are static despite a `Program` model/service.
- `app/loading.tsx` uses the old design (CTX-019).
- Cookie preferences and the newsletter form are reachable only from `/directory`, not from the footer (CTX-020).
- `PUBLIC_PAGES` omits `/press`, the four programme pages, curated albums and curated stories, so they are missing from the sitemap (CTX-021).

## Design System and Styling

**Confirmed:** the public site is styled entirely by [`components/cksi/site.css`](components/cksi/site.css), a port of the approved HTML prototype. [`DESIGN.md`](DESIGN.md) documents its tokens, typography, imagery, components and rules.

- Every rule is scoped to `.cksi-site:not(#cksi-scope)`; the id selector lets it beat Tailwind preflight, utilities and `app/globals.css`. A reset inside `.cksi-site` returns elements to browser defaults, so Tailwind classes have no visible effect on public pages. `LegacySlot` opts a subtree out of the reset (used once, for the newsletter form on `/directory`).
- Tokens are CSS custom properties (`--paper`, `--ink`, `--red`, `--sky`, `--marine`, …). Fonts (DM Serif Display, Plus Jakarta Sans, Archivo) are self-hosted from `public/cksi/`.
- Admin pages keep Tailwind, the `cksi` colour tokens in `tailwind.config.ts`, shadcn variables and the base heading styles in `app/globals.css`, and fonts loaded through `next/font` in `app/layout.tsx`.

Inconsistencies:

- `tailwind.config.ts` still contains an unrelated “NITHUB” green/deep-blue palette mapped to `primary`/`secondary`.
- `app/globals.css` sets `body` to Arial before the Tailwind base layer applies.
- Dark-mode variables and `ThemeProvider` remain, but the public site is light only.
- `site.css` is about 135 KB and carries per-page rules for every designed page; it loads on every public route.
- About 29 generated shadcn primitives in `components/ui/` are unused.

## Accessibility and Responsive Behavior

Confirmed strengths:

- The header renders a skip link to `#main`, and every public page has a single `<main id="main">`.
- Navigation uses `<details>` disclosure groups with keyboard and Escape handling; the menu button updates `aria-expanded` and its label. It collapses to the menu button at 1000px.
- The homepage hero honours `prefers-reduced-motion` (starts paused), pauses on hover and stops when the visitor uses the controls.
- The album viewer supports thumbnails, arrow keys, swipe and Escape. Films play only on request and have text descriptions.
- Public images carry explicit `width`, `height` and `alt`.
- Forms have visible labels, report errors with `role="alert"` and move focus to the success state.
- Layouts reflow at 1080px and stack at 760px, with small-phone rules down to 345px. Pages were reviewed at 375, 768, 1024 and 1440px during the redesign.
- Admin primitives (Radix dialogs, selects) provide baseline keyboard semantics.

Confirmed gaps:

- Cookie preferences are a hand-built overlay rather than a focus-trapped dialog, and are not reachable from the footer (CTX-020).
- `app/loading.tsx` renders unstyled text inside the public shell (CTX-019).
- Admin tables can overflow narrow screens; no consistent responsive table wrapper was confirmed.
- Colour contrast has not been measured; **Needs verification** through automated/manual WCAG checks.

## State Management and Data Fetching

- Server reads: direct Prisma in blog/admin blog and sitemap, service classes in homepage APIs, and cached gallery helpers for `/gallery` and `/gallery/[slug]`. Designed public pages are otherwise static.
- Browser reads: ad hoc `fetch` in most admin pages, generally from `useEffect`; `/donate/success` polls donation status. Public forms `fetch` their APIs on submit.
- URL state: blog search/category/page uses `searchParams`; most admin filters are local state and not shareable.
- Local state: dominant approach for forms, dialogs, loading, filters and upload progress. Public page behaviour is DOM-driven from `site-effects.tsx` rather than React state.
- Zustand: only the global alert dialog.
- No SWR/React Query usage, request deduplication, standardized retry, or optimistic update framework.
- Independent dashboard requests correctly use `Promise.all`; event detail also fetches event/media in parallel.
- The gallery helper uses `React.cache`, but self-fetching the application's own API adds an HTTP layer compared with direct service/Prisma access.
- Admin homepage independently fetches homepage content then hero data; this can be parallelized.
- Error behavior is inconsistent: alerts/toasts, silent catches, console logs, demo fallback data, or empty arrays.

## Forms and Client Validation

| Form | Library/client validation | Server target/validation | Personal data | UX/current gap |
|---|---|---|---|---|
| Admin login | Controlled state; HTML email/required | NextAuth credentials; Zod + bcrypt + ADMIN role | Email/password | Generic invalid-credentials message; no login rate limit/audit |
| Blog create/edit | RHF + Zod resolver | Server action + same Zod | Admin-authored content | Rich editor bundle is large; image upload uses API |
| Volunteer | Controlled state + shared Zod (`volunteerFormSchema`), two steps | `/api/volunteer` + same Zod | Name, email, phone, location, free text | Focus moves to the success state; no confirmation email |
| Donation | Controlled state; card or naira transfer; amount/currency preselect from URL | `/api/donations/checkout` (Bachs) or `/api/donations/transfer-notification` | Donor contact, transfer date, sender name | Card shown only when Bachs is configured; success page polls status |
| Contact | Controlled state; subject from `lib/validations/contact.ts` | `/api/contact` | Name, email, phone, message | Privacy note asks visitors to leave out medical and bank details |
| Newsletter signup | HTML email | `/api/newsletter` | Email | Mounted only on `/directory`; still Tailwind-styled inside `LegacySlot` |
| Partnership | Controlled state | `/api/contact` with a partnership subject | Organisation, contact, proposal | Shares the contact sheet; no separate partnership store |
| Gallery create/edit | Controlled manual state | Admin gallery APIs; partial manual validation | Content metadata | No shared Zod contract |
| Media upload | Browser MIME/size/dropzone | Cloudinary upload route; weak server checks | Files/metadata | Partial-failure/orphan risk |
| Homepage/hero | Controlled manual state | Publicly exposed APIs; no schema | Site content/media URLs | Not reflected by current public homepage |

## Backend Architecture

Current reality:

```text
route/action/page
  ├─ direct Prisma via lib/prisma.ts
  ├─ service class via lib/db/index.ts
  ├─ standalone query helper
  └─ provider fetch/SDK inline
```

Examples:

- Donation, volunteer, and gallery routes call Prisma directly.
- Homepage/hero routes call `HomepageService`.
- Blog public/admin pages and actions call direct Prisma despite `BlogService`.
- `PaystackAPI` exists, but verification is reimplemented inside the route.
- Cloudinary configuration/deletion appears in shared helpers and multiple routes.

Target architecture from [`RULES.md`](RULES.md) and [`BACKEND_FIX_EPICS.md`](BACKEND_FIX_EPICS.md):

```text
route/server action
  -> request ID and telemetry
  -> authentication/authorization
  -> shared Zod schema
  -> domain service with business invariants
  -> one Prisma repository/client or provider adapter
  -> typed result/error mapping
  -> durable logs, audit event, and metrics
```

Do not add new work to duplicated legacy paths. Consolidation is tracked in Epics 6, 7, 8, and 10.

## API and Server Action Catalog

The route maps above are the canonical endpoint inventory as of the analysis date. Cross-cutting catalog:

| Domain | Request/response pattern | Rate limit | Logs/metrics | Main known issue |
|---|---|---|---|---|
| Auth | NextAuth protocol | None explicit | Ad hoc auth error only | Brute force and security event visibility |
| Contact | JSON → `{success,message}` | 3/min/IP process-local | `console.error` | UI disconnected; formula injection; no timeout |
| Newsletter | JSON → `{success,message}` | 5/min/IP process-local | `console.error` | UI disconnected; duplicates/formula injection |
| Donations | Mixed bare and `{success,data/meta}` | Create 10/min/IP; verify none | Some custom logger/metrics; verify/webhook console | Payment binding and state-transition integrity |
| Volunteers | Typed create response; list pagination differs | Create 5/min/IP | JSON console activity | Detail/metrics authorization gaps |
| Gallery | `{events}`, `{event}`, `{media}` | None | Console only | Unbounded reads, weak validation, cleanup |
| Homepage/hero | `{success,data}` | None | Service logger | Mutations public; read failures return empty success |
| Diagnostics | Health object / metric array | Process-local | Self-referential | Public detail, mock metrics |
| Blog actions | `ActionState` | None | Console on create only | Error swallowing, duplicated service path |

## Authentication and Authorization

1. Login form calls `signIn("credentials", { redirect: false })`.
2. NextAuth credentials provider parses email/password with Zod.
3. Prisma loads the user by unique email and bcrypt compares the hash.
4. Non-`ADMIN` users are rejected even if credentials are valid.
5. JWT callback stores `id` and `role`; session callback copies them to `session.user`.
6. Type augmentation is in [`types/next-auth.d.ts`](types/next-auth.d.ts).
7. Middleware matches only `/admin/:path*`, allowing `/admin/login` and requiring a token/admin role for other admin pages.
8. Page/server-action guard redirects; API-safe guard returns JSON 401.

Critical rule: middleware does not match API routes. `app/api/admin/**` is not automatically protected.

Confirmed gaps:

- Volunteer detail/mutation and metrics routes have no guard.
- Hero/homepage mutations have no guard.
- Admin health/metrics have no guard.
- Many protected APIs use redirecting page guard inside broad catches, potentially converting auth failures to 500.
- API-safe guard conflates unauthenticated and non-admin as 401; target behavior is 401 vs 403.
- Admin login has no shared rate limit, lockout, failed-attempt audit, or alerting.
- Client/session checks improve UX but are not security controls.

## Database and Data Model

### Entity relationship diagram

```mermaid
erDiagram
    User ||--o{ Account : has
    User ||--o{ Session : has
    User ||--o{ BlogPost : authors
    GalleryEvent ||--o{ GalleryMedia : contains

    User {
      string id PK
      string email UK
      string password "sensitive"
      Role role
    }
    Account {
      string id PK
      string userId FK
      string provider
      string providerAccountId
    }
    Session {
      string id PK
      string sessionToken UK
      string userId FK
      datetime expires
    }
    VerificationToken {
      string identifier
      string token UK
      datetime expires
    }
    BlogPost {
      string id PK
      string slug UK
      string authorId FK
      PostStatus status
      string content
    }
    GalleryEvent {
      string id PK
      string slug UK
      boolean isPublished
    }
    GalleryMedia {
      string id PK
      string eventId FK
      string mediaUrl
      string cloudinaryPublicId
    }
    Volunteer {
      string id PK
      string email
      string phone
      VolunteerStatus status
    }
    Donation {
      string id PK
      string paymentReference UK
      float amount
      DonationStatus status
    }
    Program {
      string id PK
      string slug UK
      ProgramStatus status
    }
    HeroCarousel {
      string id PK
      int orderIndex
      boolean isActive
    }
    HomepageContent {
      string id PK
      string section
      int orderIndex
    }
```

### Model inventory

| Model | Purpose/relations | Constraints/indexes | Write/delete paths and sensitivity |
|---|---|---|---|
| `User` | Admin identity; parent of accounts/sessions/posts | Unique email | Seed/scripts/AuthService; password hash is sensitive |
| `Account` | NextAuth OAuth-compatible account record | Unique provider+providerAccountId; cascade on user delete | Credentials flow does not actively use provider accounts |
| `Session` | NextAuth DB session schema | Unique token; cascade on user delete | JWT strategy means DB sessions are not primary runtime storage |
| `VerificationToken` | NextAuth verification support | Unique token and identifier+token | No active email provider flow confirmed |
| `BlogPost` | Rich articles authored by User | Unique slug; indexes slug/status/featured | Server actions; user deletion has no explicit cascade |
| `HeroCarousel` | Admin-managed hero records | indexes orderIndex/isActive | HomepageService; not consumed by current public homepage |
| `Program` | Structured programs | Unique slug; indexes slug/status | Seed/service; public `/programs` uses static data |
| `GalleryEvent` | Event metadata | Unique slug; category/slug indexes | Admin gallery APIs; DB cascade deletes media rows |
| `GalleryMedia` | Cloudinary-linked event media | event/mediaType/publicId indexes | Admin media APIs; cascade does not delete Cloudinary assets |
| `Volunteer` | Applicant PII and review status | indexes email/status/capacity/createdAt | Public create; admin list; currently public detail/mutation |
| `Donation` | Donor/payment state | Unique paymentReference; donorEmail/status indexes | Create/verify/webhook; amount uses unsafe `Float` |
| `HomepageContent` | Generic editable sections | No uniqueness; no section/order index | Admin homepage APIs; not consumed by current homepage |

Index and migration concerns are detailed in [`BACKEND_AUDIT_CKSI.md`](BACKEND_AUDIT_CKSI.md). No migrations are tracked. Current `prisma/schema.prisma` is modified relative to Git and adds `DIRECT_URL`; deployed-schema equivalence **Needs verification**.

## External Services and Integrations

| Service | Entry points/auth | Timeout/retry | Failure behavior and risk |
|---|---|---|---|
| Paystack | Public key in browser; secret Bearer verification; HMAC webhook | No explicit timeout/retry | Verify route marks temporary errors failed; webhook DB failures can be acknowledged; monthly flow incomplete |
| Cloudinary | API key/secret server upload/delete; public unsigned preset in `MediaUpload` | No explicit timeout/retry | Full server buffering, client-only policy, two-step orphan risk |
| Google Sheets | Service account email/private key + sheet IDs | No explicit timeout/retry | Route returns 500; `USER_ENTERED` formula risk; called by the contact, partnership and newsletter forms |
| Google Tag Manager | `GoogleTagManager` inside `CookieProvider` | Managed script behavior | Loads only after analytics consent; see [`ANALYTICS.md`](ANALYTICS.md) |
| Email | Template generator only | No transport configured | Receipt, volunteer, and admin notifications are TODOs |
| Upstash Redis | Packages installed | Not used | Rate limiting remains process-local |
| Neon/PostgreSQL | Prisma `DATABASE_URL`, schema `DIRECT_URL` | Prisma defaults | Two client pools; direct/pooled deployment behavior needs verification |
| Supabase | Historical setup/migration scripts | Script-specific | Runtime no longer uses it; docs are stale and export script embeds infrastructure identifiers |
| Monitoring provider | None | — | Console/process memory only; no durable store, tracing, or alerting |

## Feature Data Flows

### Public homepage content and hero loading

`app/page.tsx` renders `HomePage` from `components/cksi/pages/homepage.tsx` plus Organization structured data. The hero portraits, captions and section content are static markup; `SiteEffects` rotates the hero every six seconds (paused for reduced motion, on hover and after manual navigation).

**Confirmed:** `HomepageContent` and `HeroCarousel` are not read by any public page. Admin changes through `/api/homepage` and `/api/hero` do not control the visible homepage (CTX-010). The homepage no longer shows database gallery events.

### Admin authentication/session propagation

```mermaid
sequenceDiagram
    Admin browser->>NextAuth: credentials signIn
    NextAuth->>Zod: parse email/password
    NextAuth->>PostgreSQL: find User
    NextAuth->>bcrypt: compare password
    NextAuth->>JWT: add user id + role
    JWT-->>SessionProvider: session.user.id/role
    Middleware->>Admin page: require token and ADMIN role
    API route->>Shared guard: only when route explicitly calls it
```

### Blog lifecycle

Updated 2026-12-25: there is no admin blog editor. Curated stories are code ([PUBLISHING.md](PUBLISHING.md)). Historic database posts are read-only:

1. The public list merges curated stories with published posts and supports `q`, `category` and page.
2. The public detail page loads by slug, hides drafts in production, sanitizes HTML and renders it.
3. Corrections or withdrawals are reviewed SQL updates by an engineer.

### Donation and Paystack

```mermaid
sequenceDiagram
    Donor->>/api/donations/create: amount/contact/type
    API->>PostgreSQL: create PENDING Donation
    API-->>Browser: id + internal reference
    Browser->>Paystack Inline: public key, amount, reference
    Paystack-->>Browser: callback reference
    Browser->>/api/donations/verify: reference + donation_id
    API->>Paystack: verify reference with secret
    API->>PostgreSQL: COMPLETED or FAILED
    Paystack->>/api/webhooks/paystack: signed event
    Webhook->>PostgreSQL: reconcile by paymentReference
```

Trust boundary: all browser fields are untrusted. Completion currently does not prove reference/amount/currency/customer match. Listing/export are admin-protected. The admin export endpoint exists, but its UI button is not connected.

### Volunteer

1. RHF and shared Zod validate client-side.
2. Public API repeats Zod validation and applies process-local IP limit.
3. API checks same email in prior 24 hours, then inserts.
4. Admin list API is protected and paginated.
5. Metrics API returns counts plus recent full records without auth.
6. Detail/status/delete API has no auth.
7. Admin UI filters current page locally, updates status, and exports current loaded records to CSV.

### Gallery and Cloudinary

Updated 2026-12-25: upload, editing and the Cloudinary upload API were removed. Curated albums are code. Historic database events are read through [`lib/gallery-data.ts`](lib/gallery-data.ts), shared by `/gallery`, `/gallery/[slug]` and the public JSON routes, with no HTTP request to the site itself. Media is counted by type, and a cover pointing at hidden media is skipped. A database failure is reported as unavailable, never as "no events" or "not found". Successful reads are cached for 60 seconds. Existing Cloudinary URLs continue to be served by Cloudinary.

### Contact and newsletter

- Contact API: public JSON → shared Zod validation and rate limit. Then either Google Sheets `Contact!A:H` (`CONTACT_INTAKE_MODE=sheets`, the default) or, with `inbox`, an `Enquiry` row plus two queued `NotificationDelivery` rows in one transaction. A repeated `submissionKey` returns the original reference.
- Notification worker ([`lib/notifications/worker.ts`](lib/notifications/worker.ts)) claims jobs with `FOR UPDATE SKIP LOCKED`. It runs after each submission and from `/api/admin/jobs/send-notifications`; delivery is at least once.
- Newsletter API: public JSON → email/source validation/rate limit → Google Sheets `Newsletter!A:D`.
- `/contact` and `/partnerships` post to the contact API; `NewsletterSignupForm` (on `/directory`) posts to the newsletter API with source `directory`.

### Admin overview and reports

Overview, Donations, list/export APIs and Traffic & SEO share one reporting definition ([`lib/admin/donation-reporting.ts`](lib/admin/donation-reporting.ts)). A confirmed gift is COMPLETED, has an exact amount and a confirmation date, and was not paid through a sandbox checkout. Totals are per currency. Every panel fails on its own and never shows a failed query as zero.

### Health, logs, metrics, rate limits, jobs

- Health checks DB, Paystack bank endpoint, and a Cloudinary sample, then returns recent process logs and system metrics.
- Metrics are in an in-memory array; `active_connections` is random.
- Rate limits are an in-memory map with periodic cleanup.
- Logging middleware is defined but not wired and would not observe the final route response.
- Job endpoints exist for notifications, receipts and payment recovery, but no schedule is configured or confirmed (see [SETUP.md](SETUP.md)).

## Validation and Error Handling

Good patterns:

- Volunteer client/server share one Zod schema.
- Blog action validates before write.
- Auth parses credentials.
- Meaningful 201/409/429/503 statuses exist in selected routes.

Gaps:

- Most route bodies/query strings are not schema-validated.
- Pagination values are unbounded.
- Ingest-time HTML encoding is used for donation fields.
- Broad catches convert conflicts/not-found/auth/dependency errors to 500.
- Homepage services return empty arrays on DB error, producing false success.
- Provider calls have no timeouts.
- Demo data and silent catches obscure outages.
- API envelopes, pagination keys, and error codes differ by domain.
- No error correlation/request ID exists.

## Logging, Metrics, Audit, and Health

| Capability | Current state |
|---|---|
| Event schema | Generic `level/message/timestamp/metadata`; volunteer has separate `action` JSON shape |
| Transport | Console plus in-memory arrays |
| Retention | Last 1,000 logs/10,000 metrics per process; lost on restart |
| Redaction | No central recursive redaction policy |
| Request/correlation IDs | None |
| Audit storage | None |
| Metrics backend | Process memory |
| Health | Public `/api/admin/health`; includes recent logs and details |
| Metrics API | Public `/api/admin/metrics` |
| Admin pages | No logs, metrics, audit, or operations pages |
| Alerting | None |
| Scheduled cleanup | None |

Missing instrumentation is broad: auth outcomes, authorization failures, payment mismatches/retries, webhook identity/duplicates, upload policy/cleanup, Google dependency latency, admin actor mutations, DB query latency, and end-to-end route statuses.

## Security Model and Trust Boundaries

- Public/admin browser inputs are untrusted and require server validation.
- Admin page visibility is enforced by middleware, but API access requires explicit guards.
- JWT session contains user ID/role; secret/cookie management is delegated to NextAuth.
- Prisma parameterizes application queries. Tagged raw SQL health/version queries have no user input.
- Paystack webhooks verify HMAC before parsing.
- Payment verification integrity is incomplete.
- Uploads trust client type/size and can exhaust memory.
- Google Sheets `USER_ENTERED` allows spreadsheet formula interpretation.
- Blog HTML is sanitized with `sanitize-html`, but style/class attributes are broadly allowed.
- Same-origin browser behavior is relied upon; no permissive CORS configuration exists.
- Custom CSRF helpers exist but are not integrated; NextAuth supplies its own protections for auth routes.
- Secrets are environment-based and `.env*` is ignored. Public variables intentionally enter client bundles.
- Predictable admin credentials remain in tracked scripts.
- PII includes donor contact data, volunteer applications, contact rows, and newsletter emails. Access/audit/retention policies are not documented.
- Security headers include HSTS, frame denial, MIME sniff protection, referrer policy, and CSP. CSP permits `'unsafe-inline'` and `'unsafe-eval'`, weakening script/style protection.

## Performance and Caching

- Good: parallel blog/dashboard/event fetches; React cache for gallery; 60-second gallery revalidation; paginated blog/donation/volunteer lists; capped donation export.
- Risks: unbounded gallery/media/program/homepage reads; caller-controlled limits; client-side gallery refetch; duplicate Prisma pools; full upload buffering; provider calls without timeout; real-time aggregate counts.
- Client bundles: admin blog editor is about 295 KB first-load JS; gallery/volunteer pages are also comparatively heavy. Dynamic import is not used for Tiptap.
- RSC serialization is generally limited, but gallery detail passes full media collections to a Client Component.
- Next images are unoptimized globally.
- Long admin tables are not virtualized; gallery media is not paginated.
- Composite indexes matching actual filter/order patterns are missing.

## Testing and Quality Gates

### Inventory

| Test type | State |
|---|---|
| Unit/integration | Vitest 4.1.9 configured for Node/TypeScript; twenty-nine tests pass across environment safeguards, helper units, provider adapters/fixtures, and focused route coverage |
| Route/auth/provider | Reusable auth fixtures, route request/context builders, response assertions, and shared provider fixtures now exist under `tests/helpers/`. Route coverage proves current admin-route `401` behavior on donations, validation failure handling on volunteer create, signed Paystack webhook handling, mocked Cloudinary upload/delete behavior, and mocked Google Sheets writes. |
| Component/accessibility | None |
| E2E | None |
| Security/migration/load | None |
| CI | `.github/workflows/backend-tests.yml` runs `npm test` on pull requests and pushes to `dev`/`main`; full BE-0004 gates are not present |
| ESLint config | None found |
| Formatter config | None found |

### Commands run on 2026-06-23

| Command | Result |
|---|---|
| `pnpm test tests/unit/helpers/backend-test-helpers.test.ts tests/integration/app/api/donations/list/route.test.ts tests/integration/app/api/volunteer/route.test.ts` | **Passed.** Three files and eight tests passed for the new helper layer and focused route coverage. |
| `pnpm test tests/unit/lib/paystack.test.ts tests/integration/app/api/webhooks/paystack/route.test.ts tests/integration/app/api/storage/cloudinary/upload/route.test.ts tests/integration/app/api/google-sheets-routes.test.ts` | **Passed.** Four files and fifteen tests passed for Paystack, Cloudinary, and Google Sheets provider mocks and route coverage. |
| `pnpm test` | **Passed.** Nine files and twenty-nine tests passed, including the new provider-mock coverage. |
| `CI=1 pnpm test` | **Passed.** The same twenty-nine tests passed in non-watch CI mode. |
| `env DATABASE_URL=... DIRECT_URL=... PAYSTACK_SECRET_KEY=... CLOUDINARY_API_SECRET=... GOOGLE_PRIVATE_KEY=... pnpm test` | **Passed.** Safeguard tests confirmed runtime database/provider values were removed before test modules loaded. Placeholder values only were used. |
| `pnpm test:coverage` | **Passed.** V8 coverage output was generated under ignored `coverage/`; current sample coverage is intentionally narrow. |
| `pnpm exec tsc --noEmit --pretty false -p tsconfig.test.json` | **Passed.** Test configuration, NextAuth test typing, helper modules, and auth/provider route tests type-check independently. |
| `pnpm exec tsc --noEmit --pretty false --incremental false` | **Failed before the build completed because the repository `tsconfig.json` includes `.next/types/**/*.ts` and the generated files were absent at that moment.** |
| `pnpm exec tsc --noEmit --pretty false --incremental false` (after `pnpm build`) | **Failed on pre-existing application errors.** Errors include Next.js 15 route/page params in hero/homepage/blog, implicit `any` in admin homepage, blog form optional string mismatch, broken toast exports/types, value imports exported as types in DB services, and broken `types/blogs.ts`. No BE-0001, BE-0002, or BE-0003 file appeared in the error output. |
| `CI=1 pnpm lint` | **Failed on the pre-existing missing ESLint configuration.** `next lint` opened the configuration prompt and exited 1. |
| `pnpm build` | **Passed.** Prisma generated and Next built 47 pages/routes. Output still states “Skipping validation of types” and “Skipping linting”; prerender also attempted the configured gallery/database path and logged its existing unavailable-dependency fallback. |

BE-0001 establishes a runnable safety-net foundation, not broad route/provider coverage or the complete CI gate. The green production build remains an invalid type/lint quality signal and still contradicts [`RULES.md`](RULES.md).

## Environment Variables

Names only; no values were copied.

| Variable | Class | Consumers/purpose | Required state / safe validation |
|---|---|---|---|
| `NEXTAUTH_URL` | Server/runtime config | NextAuth canonical URL | Required by deployment; valid HTTPS production URL |
| `NEXTAUTH_SECRET` | Secret | JWT/session signing | Required; high-entropy, non-public |
| `DATABASE_URL` | Secret | Prisma runtime and migration script | Required; PostgreSQL URL |
| `DIRECT_URL` | Secret | Prisma direct connection | Required by current schema; missing from `.env.example` |
| `TEST_DATABASE_URL` | Test-only secret | Vitest setup maps this to `DATABASE_URL` for integration tests | Optional; PostgreSQL URL whose database name contains `test`; never production/staging/shared development |
| `TEST_DIRECT_URL` | Test-only secret | Vitest setup maps this to `DIRECT_URL` | Optional; same safety rules as `TEST_DATABASE_URL`; falls back to the test database URL |
| `NEXT_PUBLIC_SITE_URL` | Public | Fallback origin for Bachs return URLs and alert links (the gallery no longer self-fetches) | Optional; valid origin |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Public | Paystack Inline | Required for donations; expected public-key prefix |
| `PAYSTACK_SECRET_KEY` | Secret | Verify, webhook HMAC, health | Required for payments; never client-exposed |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Public | URLs/upload configuration/health | Required for media |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Public | No consumer since the upload screens were removed | Legacy; can be removed from the deployment |
| `CLOUDINARY_API_KEY` | Server credential | Only the unused `lib/cloudinary.ts` | Not needed by the running app; keep for any engineer-led withdrawal |
| `CLOUDINARY_API_SECRET` | Secret | Same | Same; never client-exposed |
| `CLOUDINARY_URL` | Secret-ish composite | Listed in example; no direct code consumer found | Optional/legacy; remove if unused |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Server credential | Sheets auth | Required for contact/newsletter APIs |
| `GOOGLE_PRIVATE_KEY` | Secret | Sheets auth | Required; preserve newline encoding |
| `CONTACT_SHEET_ID` | Server identifier | Contact tab | Required if API is used |
| `NEWSLETTER_SHEET_ID` | Server identifier | Newsletter tab | Required if API is used |
| `NEXT_PUBLIC_GA_ID` | Public | Google Analytics | Optional; guard missing configuration |
| `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY` | Secret/server | GA4 Data API and Search Console reads in Traffic & SEO | Optional; read-only service account |
| `GSC_SITE_URL` | Server | Exact Search Console property | Optional; missing shows "Connect Search Console" |
| `CKSI_NOTIFICATION_RECIPIENTS` | Server | Approved staff alert mailboxes (`label:address,...`) | Required before inbox intake |
| `CONTACT_INTAKE_MODE` | Server | `sheets` (default) or `inbox` | Switch only after the scheduler is verified |
| `CRON_SECRET` | Secret | Bearer token for scheduled job endpoints | 16+ characters |
| `HEALTH_CHECK_TOKEN` | Secret | Example only; health route does not use it | Intended but currently ineffective |
| `EMAIL_FROM`, `EMAIL_SERVER_*`, `EMAIL_REPLY_TO` | Secret/server | SMTP for receipts, acknowledgements and staff alerts | Required for email |
| `SUPABASE_URL` | Secret/server | Historical migration script | Script-only; not in `.env.example` |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret | Migration script | Script-only; highly sensitive |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | No consumer (SETUP.md rewritten 2026-12-25) | Legacy |
| `NODE_ENV` | Runtime | Logging, cookies, draft visibility | Framework-managed |

## Local Development Commands

Verified against [`package.json`](package.json):

```bash
npm install
npm run dev
npm test
npm run test:watch
npm run test:coverage
npm run db:generate
npm run db:push
npm run db:migrate
npm run db:seed
npm run db:studio
```

Notes:

- `npm run lint` is declared but not usable until ESLint is configured.
- No typecheck script exists; use `npx tsc --noEmit`.
- Backend test conventions and database isolation/reset rules are documented in [`TESTING.md`](TESTING.md). Copy [`.env.test.example`](.env.test.example) to ignored `.env.test.local` only when an integration test needs a disposable PostgreSQL database.
- `npx tsc --noEmit -p tsconfig.test.json` type-checks the test harness independently of existing application errors.
- `db:push` bypasses migration history and should not be the production schema workflow.

## Build and Deployment Commands

```bash
npm run build   # prisma generate && next build
npm run start
```

**Confirmed:** current builds ignore type and lint failures. Remove the ignore flags only after fixing errors and configuring ESLint. Fonts are self-hosted with `next/font/local` from `public/cksi`, so builds need no network access to Google Fonts.

**CI:** [`.github/workflows/backend-tests.yml`](.github/workflows/backend-tests.yml) installs with `npm ci` on Node 22 and runs `npm test`. Type checking, linting, builds, migration checks, and coverage artifacts remain in BE-0004 scope.

**Inferred deployment:** likely Vercel + Neon based on comments, serverless dependencies, and admin copy. **Needs verification:** production provider, runtime regions, pooled/direct DB URLs, webhook URL, cron support, backups, environment separation, and secret rotation.

## Known Issues, Risks, and Technical Debt

This table summarizes current high-value issues. See [`BACKEND_AUDIT_CKSI.md`](BACKEND_AUDIT_CKSI.md) for reasoning and [`BACKEND_FIX_EPICS.md`](BACKEND_FIX_EPICS.md) for implementation tasks.

| ID | Severity | Area | Confirmed issue | Evidence | Consequence | Planned fix |
|---|---|---|---|---|---|---|
| CTX-001 | Critical | Payments | Verification can complete unrelated donation and ignores amount/currency/email match | donation verify route | Untrustworthy financial records | BE-0301–0305 |
| CTX-002 | Critical | Authorization | Volunteer record and metrics APIs expose/mutate PII without guard | volunteer routes | Data exposure/deletion | BE-0102–0103 |
| CTX-003 | Critical | Authorization | Hero/homepage mutations are public | hero/homepage routes | Public content compromise | BE-0104–0105 |
| CTX-004 | Critical | Credentials | Admin scripts contain predictable credentials | seed/admin scripts | Privileged compromise | BE-0201 |
| CTX-005 | Important | Uploads | Client-only policy, full buffering, non-atomic finalization | upload page/route | Abuse, OOM, orphan storage | Epic 4 |
| CTX-006 | Important | Webhooks | Handler errors swallowed; no event idempotency | Paystack webhook | Lost retries/inconsistent state | BE-0304 |
| CTX-007 | Important | Database | Float money, no migrations, two clients | schema/Prisma modules | Rounding/deployment/connection risk | Epic 6 |
| CTX-008 | Important | Quality | Type/lint failures remain hidden in build; BE-0001 added the initial test runner, BE-0002 added reusable auth/route helpers, and BE-0003 added provider mocks, but the full CI gate is still missing | command results/config/tests workflow | Unchecked types and skipped lint/build validation can still regress | BE-0004 |
| CTX-009 | Important | Observability | Process-local logs/metrics/rate limits; random connection metric | monitoring code | Misleading operations | Epics 7–9 |
| CTX-010 | Important | Homepage | Admin-managed hero/content not rendered publicly | page vs homepage service | Admin edits appear ineffective | Needs product/frontend remediation |
| CTX-011 | Resolved | Forms | Contact and partnership forms now post to `/api/contact`; the newsletter form posts to `/api/newsletter` | client components | — | Done with the UI rebuild |
| CTX-012 | Important | Dashboard | Placeholder/mismatched stats and demo fallback | admin dashboard/stats APIs | Misleading admin data | BE-0907 |
| CTX-013 | Important | Validation | Most external boundaries lack shared schemas/bounds | API catalog | Invalid/expensive requests | Epic 5 |
| CTX-014 | Important | Security | Google Sheets formula injection; CSP unsafe directives | Sheets routes/config | Staff/browser risk | BE-0505 + CSP hardening |
| CTX-015 | Important | Privacy | Cookie manager is now mounted once inside `CookieProvider` and GTM waits for analytics consent; the preferences overlay is not a focus-trapped dialog | CookieProvider, [`ANALYTICS.md`](ANALYTICS.md) | Keyboard/screen-reader friction | Accessibility fix |
| CTX-016 | Nice-to-have | Frontend | Old public components, `data/` and the old toast system were removed on 2026-12-25. Remaining: ~29 unused shadcn primitives, duplicate `use-mobile` hooks, NITHUB Tailwind palette | repository map | Maintenance noise | Optional cleanup |
| CTX-017 | Important | Routing | Blog detail uses synchronous params under Next 15 | typecheck output | Type failure/runtime fragility | BE-0506 |
| CTX-018 | Important | Performance | Unbounded gallery/media and unoptimized images; `site.css` (~135 KB) loads on every public route | gallery/config, `components/cksi/site.css` | Payload and bandwidth growth | Epic 11 |
| CTX-019 | Nice-to-have | Frontend | `app/loading.tsx` still uses the old Tailwind/Framer Motion design; inside the public shell its styles are reset, so it shows unstyled "CKSI Loading..." text | `app/loading.tsx`, `site.css` reset | Inconsistent loading state | Rebuild in the new design or remove |
| CTX-020 | Important | Privacy/UX | Cookie settings and the newsletter form appear only on `/directory`; the site footer links to `/directory` but has no cookie-settings control | `components/cksi/site-footer.tsx`, `components/cksi/pages/directory.tsx` | Visitors cannot easily change consent | Add cookie settings (and newsletter if wanted) to the footer |
| CTX-021 | Important | SEO | `PUBLIC_PAGES` omits `/press`, the four programme pages, curated albums and curated stories, so the sitemap misses them | `lib/public-seo.ts`, `app/sitemap.ts` | Weaker indexing | Add the routes and update `tests/unit/lib/sitemap.test.ts` |

Already-present partial mitigations, not completed epics:

- API-safe admin guard exists and is used for donation list/export and volunteer list.
- Volunteer create has shared Zod, rate limit, duplicate response, and structured activity events.
- Paystack webhook signature verification exists.
- Gallery public list has one-minute revalidation and limits preview media to one image.
- Donation export is capped at 5,000 rows.

## Active Remediation Plan

BE-0001, BE-0002, and BE-0003 are complete with code-and-test evidence. All later tasks remain unchecked; partial foundations outside the selected tasks are not classified as completed epics.

| Epic | Priority | Status | Dependency/first useful outcome |
|---|---|---|---|
| 0 Testing safety net | P0 | In progress — BE-0001, BE-0002, and BE-0003 complete | Add the full CI quality gate |
| 1 Authorization/PII | P0 | Not started | Protect volunteer/content/diagnostics routes |
| 2 Admin credentials/login | P0 | Not started | Remove predictable scripts, shared login limit/events |
| 3 Donation reconciliation | P0 | Not started | Central invariant and durable webhooks |
| 4 Media security | P1 | Not started | Signed direct uploads and compensation |
| 5 Validation/contracts | P1 | Not started | Shared Zod, bounded pagination, response envelope |
| 6 Database foundations | P1 | Not started | Baseline migration, exact money, one Prisma client |
| 7 Logging/audit | P1 | Not started | Durable structured events and request IDs |
| 8 Metrics/rate limit/health | P1 | Not started | Shared backend, real values, split diagnostics |
| 9 Admin operations UI | P2 | Not started | Protected logs/metrics/audit/health pages |
| 10 Service cleanup | P2 | Not started | Thin routes and one invariant path |
| 11 Performance | P2 | Not started | Pagination, limits, provider resilience |
| 12 Production readiness | P1/P2 | Not started | Runbooks and final security/load/recovery checks |

Recommended execution order is the dependency order in the epic file: establish tests, close P0 authorization/credential gaps, establish DB foundations, fix payments, then uploads/contracts/observability.

## Safe Change Guide

### Preferred placement

- New page/layout/boundary: `app/<route>/` for routing, metadata and data; designed markup in `components/cksi/pages/<name>.tsx`, registered in `components/cksi/route-map.ts`. Follow [`DESIGN.md`](DESIGN.md).
- Public styling: `components/cksi/site.css`, scoped under `.cksi-site:not(#cksi-scope)` and `[data-page=<key>]` for page rules.
- Public behaviour: `components/cksi/site-effects.tsx`, or a Client Component passed through a page slot.
- Shared feature UI: `components/<feature>/`.
- Primitive wrapper: `components/ui/` only when it is truly generic (admin only).
- Client behavior: `hooks/`.
- Request schemas: `lib/validations/<domain>.ts`, inferred types exported from Zod.
- Domain invariant: `lib/<domain>/service.ts` or an agreed domain directory introduced under BE-1001.
- Provider adapter: one module per provider under `lib/`.
- Database schema/migration: `prisma/schema.prisma` plus reviewed `prisma/migrations/`.
- Tests: use top-level `tests/`; mirror backend paths under `tests/unit/` or `tests/integration/`, place shared safeguards in `tests/setup/`, and keep reusable auth/request/assertion helpers in `tests/helpers/` as documented in [`TESTING.md`](TESTING.md).
- Logs/metrics: shared telemetry contract/wrapper, never raw console bodies.

### Do not copy

- Direct Prisma from new route handlers when a domain service should own the rule.
- Redirecting `requireAdminAuth` inside APIs.
- Browser-only authorization, validation, upload limits, or destructive confirmation.
- `any`, request-body casts, process-local production controls, demo fallback data, silent empty-array errors, or hard-coded credentials.
- New use of the second Prisma client, Supabase docs, or unrelated NITHUB tokens.
- Tailwind utilities, shadcn primitives, `next/image` wrappers or Framer Motion on public pages. Use `site.css` classes and `site-effects.tsx`.

### Minimum verification by change type

- Frontend: keyboard/focus, 375/768/1024/1440px, reduced motion, empty/loading/error states, TypeScript, lint. There are no component tests; the Vitest suite covers backend code only.
- Backend: anonymous/user/admin authorization, Zod failures, status/error code, provider timeout/failure, structured logs/metrics.
- Database: migration on production-like copy, rollback/backup notes, index/query plan, data backfill verification.
- Payment: reference/amount/currency/email mismatch, duplicate/out-of-order webhook, timeout, idempotency.
- Upload: MIME spoof, magic bytes, byte/dimension/duration limits, duplicate finalization, Cloudinary failure/cleanup.
- Auth: generic errors, brute-force limit, JWT/session role, page and API enforcement.

### Extra-caution files

- [`prisma/schema.prisma`](prisma/schema.prisma)
- [`lib/auth.ts`](lib/auth.ts), [`middleware.ts`](middleware.ts), [`lib/auth-helpers.ts`](lib/auth-helpers.ts)
- donation create/verify/webhook routes
- Cloudinary upload/delete routes
- volunteer record/metrics routes
- [`next.config.mjs`](next.config.mjs)
- root layout/provider/cookie/analytics files
- admin seed/provisioning/migration scripts

## Implementation Activity Log

### 2026-06-23 — BE-0001: Add the backend test toolchain

**Status:** Complete

**Objective**

- Add a Next.js 15/TypeScript-compatible backend unit/integration test runner, required scripts, safe test environment strategy, database isolation/reset documentation, a sample service test, and test-only CI execution.

**Actions taken**

1. Freshly read `PROJECT_CONTEXT.md`, `RULES.md`, `BACKEND_FIX_EPICS.md`, the complete Epic 0 requirements, and BE-0001 before implementation inspection.
2. Inspected Git status, `package.json`, `pnpm-lock.yaml`, `.gitignore`, `.env.example`, `tsconfig.json`, existing backend modules, environment consumers, and the absence of existing tests/workflows. Preserved the user-owned `components/layout/header/navbar.tsx` and `prisma/schema.prisma` changes and unrelated untracked planning files.
3. Selected Vitest with V8 coverage, a top-level `tests/` convention, and a separate `tsconfig.test.json`. Added `test`, `test:watch`, and `test:coverage` scripts and pinned the existing pnpm version for reproducible CI setup.
4. Added a pre-test environment safeguard that removes runtime database/provider credentials, maps only `TEST_DATABASE_URL`/`TEST_DIRECT_URL`, rejects non-PostgreSQL or non-test database names, and blocks unmocked HTTP requests.
5. Added sample `SecurityUtils` service tests and direct safeguard tests. No database query, Paystack call, Cloudinary call, Google Sheets call, or other external HTTP request is made.
6. Added `.env.test.example`, documented test variables in `.env.example`, ignored generated coverage, and documented disposable-database migration, transaction rollback, fixture cleanup, and explicit-reset rules in `TESTING.md`.
7. Added `.github/workflows/backend-tests.yml` to run `pnpm test` on pull requests and pushes to `dev`/`main`. Deliberately left type/lint/build/migration/coverage publication to BE-0004.
8. Reviewed the task diff for whitespace, secrets, generated coverage, unrelated edits, and task-boundary violations. No application runtime path, schema, migration, log, metric, or audit event changed.
9. Updated BE-0001 status/evidence in `BACKEND_FIX_EPICS.md` and revised canonical testing, environment, commands, risks, remediation status, safe-change guidance, and evidence sections in this document.

**Files changed**

- `package.json` — added pnpm metadata, Vitest scripts, and test dependencies.
- `pnpm-lock.yaml` — locked Vitest 4.1.9 and V8 coverage dependencies.
- `vitest.config.ts` — configured Node tests, `@` alias resolution, setup, and coverage output.
- `tsconfig.test.json` — added an independent TypeScript gate for the test harness.
- `tests/setup/environment.ts` — added database/provider isolation and external HTTP blocking.
- `tests/unit/lib/security.test.ts` — added the sample backend service test.
- `tests/unit/test-environment.test.ts` — verified environment and network safeguards.
- `.env.test.example` — defined blank test-only database variable names.
- `.env.example` — documented blank test database variable names.
- `.gitignore` — allowed committed environment examples and ignored coverage output.
- `TESTING.md` — documented commands, conventions, environment isolation, and database reset strategy.
- `.github/workflows/backend-tests.yml` — added test-only CI execution.
- `BACKEND_FIX_EPICS.md` — marked only BE-0001 complete and recorded evidence.
- `PROJECT_CONTEXT.md` — updated the canonical project state and this activity log.

**Commands and verification**

- `pnpm add -D vitest @vitest/coverage-v8` — failed because sandbox DNS was unavailable and pnpm selected a different store.
- `pnpm --store-dir /Users/naijaghost/Library/pnpm/store/v10 add -D vitest @vitest/coverage-v8` — passed after approved network access; existing unrelated peer warnings were reported.
- `pnpm test` — passed; two files and six tests.
- `env DATABASE_URL='postgresql://prod:prod@production.invalid:5432/cksi' DIRECT_URL='postgresql://prod:prod@production.invalid:5432/cksi' PAYSTACK_SECRET_KEY='production-placeholder' CLOUDINARY_API_SECRET='production-placeholder' GOOGLE_PRIVATE_KEY='production-placeholder' pnpm test` — passed; placeholder runtime values were stripped and no connection/request occurred.
- `pnpm test:coverage` — passed; V8 coverage generated.
- `pnpm exec tsc --noEmit --pretty false vitest.config.ts tests/setup/environment.ts tests/unit/lib/security.test.ts --module esnext --moduleResolution bundler --target es2022 --skipLibCheck --strict --esModuleInterop --types node,vitest/globals` — failed because the one-off command did not load the repository path alias; resolved by adding `tsconfig.test.json`.
- `pnpm exec tsc --noEmit --pretty false -p tsconfig.test.json` — passed.
- `CI=1 pnpm test` — passed; two files and six tests.
- `pnpm exec tsc --noEmit --pretty false --incremental false` — failed on the pre-existing application errors listed in Testing and Quality Gates; no BE-0001 file failed.
- `CI=1 pnpm lint` — failed because the pre-existing ESLint configuration is absent and `next lint` opened its setup prompt.
- `pnpm build` — passed and built 47 pages/routes; it still skipped type/lint checks and logged the existing unavailable gallery/database dependency during prerender.
- `git diff --check` — passed.

**Migrations and data actions**

- None. No schema edit, migration, seed, reset, or data write was performed. `pnpm build` executed the existing prerender path, which attempted and failed an existing gallery database read before its fallback allowed the build to finish.

**Security and privacy**

- Test startup removes runtime database and provider credentials, accepts only explicitly named test database URLs with a `test` database name, blocks unmocked HTTP, and stores no secret values in committed examples. No personal data is used.

**Observability**

- No change. BE-0001 adds test infrastructure only and does not introduce a production backend path.

**Remaining issues**

- BE-0002 authentication helpers, BE-0003 provider mocks, and BE-0004 full CI gates remain incomplete. Repository-wide TypeScript and lint failures remain under CTX-008.

### 2026-06-23 — BE-0002: Add reusable authentication test helpers

**Status:** Complete

**Objective**

- Add reusable test-only fixtures for anonymous, normal-user, and admin sessions; route request/context builders for JSON bodies and query strings; and shared assertions for auth, validation, and successful admin JSON responses.

**Actions taken**

1. Freshly read `PROJECT_CONTEXT.md`, `RULES.md`, `BACKEND_FIX_EPICS.md`, the complete Epic 0 requirements, and BE-0002 before implementation inspection.
2. Inspected `git status`, `lib/auth.ts`, `lib/auth-helpers.ts`, `types/next-auth.d.ts`, `tests/setup/environment.ts`, `vitest.config.ts`, `tsconfig.test.json`, `app/api/donations/list/route.ts`, `app/api/donations/export/route.ts`, `app/api/donations/verify/route.ts`, `app/api/volunteer/route.ts`, `app/api/volunteer/[id]/route.ts`, `app/api/volunteer/metrics/route.ts`, and `prisma/schema.prisma` role enums to match the helper layer to the current session and route contracts.
3. Preserved the pre-existing/user-owned `components/layout/header/navbar.tsx` and `prisma/schema.prisma` changes and unrelated untracked planning/context files.
4. Added `tests/helpers/auth.ts` with `anonymousSession`, `userSession`, and `adminSession` fixtures plus a `mockSession` helper bound to mocked `getSession`.
5. Added `tests/helpers/routes.ts` with reusable `createRouteRequest` and async `createRouteContext` builders for route handlers that accept query parameters, JSON bodies, and dynamic `params`.
6. Added `tests/helpers/assertions.ts` with reusable `expectUnauthorized`, `expectForbidden`, `expectValidationFailure`, and `expectAdminJsonSuccess` assertions that future route tests can reuse without duplicating response parsing logic.
7. Added `tests/unit/helpers/backend-test-helpers.test.ts` to verify the session fixtures, request/context builders, and reusable assertions, including a direct `403` response assertion without changing production auth behavior.
8. Added focused route tests in `tests/integration/app/api/donations/list/route.test.ts` and `tests/integration/app/api/volunteer/route.test.ts` to prove the helpers against real route entry points for anonymous/non-admin rejection, admin access with query parameters, and volunteer validation failure with JSON input.
9. Updated `tsconfig.test.json` to include `types/**/*.d.ts` so the NextAuth session augmentation applies to the test helper and route-test imports.
10. Reviewed the task diff for scope, secrets, whitespace, and overlap with later epic tasks. No application runtime path, schema, migration, provider integration, log, metric, or audit behavior changed.
11. Updated BE-0002 status/evidence in `BACKEND_FIX_EPICS.md` and revised canonical testing, remediation-status, safe-change, and evidence sections in this document.

**Files changed**

- `tests/helpers/auth.ts` — added reusable session fixtures and mocked-session utility.
- `tests/helpers/routes.ts` — added request and dynamic-route context builders.
- `tests/helpers/assertions.ts` — added reusable response assertions for auth, validation, and admin JSON success.
- `tests/unit/helpers/backend-test-helpers.test.ts` — verified helper behavior directly.
- `tests/integration/app/api/donations/list/route.test.ts` — added focused admin-auth route coverage using the new helpers.
- `tests/integration/app/api/volunteer/route.test.ts` — added focused validation-failure coverage using the new JSON request helper.
- `tsconfig.test.json` — included NextAuth augmentation types for test-harness type checking.
- `BACKEND_FIX_EPICS.md` — marked only BE-0002 complete and recorded evidence.
- `PROJECT_CONTEXT.md` — updated the canonical project state and this activity log.

**Commands and verification**

- `pnpm test tests/unit/helpers/backend-test-helpers.test.ts tests/integration/app/api/donations/list/route.test.ts tests/integration/app/api/volunteer/route.test.ts` — failed initially because one helper test asserted the mocked session function was called once after three deliberate calls; resolved by removing the incorrect call-count assertion.
- `pnpm exec tsc --noEmit --pretty false -p tsconfig.test.json` — failed initially because `types/next-auth.d.ts` was not included in the test TypeScript program; resolved by adding `types/**/*.d.ts` to `tsconfig.test.json`.
- `pnpm test tests/unit/helpers/backend-test-helpers.test.ts tests/integration/app/api/donations/list/route.test.ts tests/integration/app/api/volunteer/route.test.ts` — passed; three files and eight tests.
- `pnpm test` — passed; five files and fourteen tests.
- `CI=1 pnpm test` — passed; five files and fourteen tests in CI mode.
- `pnpm exec tsc --noEmit --pretty false -p tsconfig.test.json` — passed; test helper and route-test typing succeeded.
- `pnpm exec tsc --noEmit --pretty false --incremental false` — failed before the build completed because the repository `tsconfig.json` includes `.next/types/**/*.ts` and the generated files were absent at that moment.
- `pnpm build` — passed and built 47 pages/routes; it still skipped type/lint checks and logged the existing sandbox `fetch failed` messages plus the existing gallery/database fallback during prerender.
- `pnpm exec tsc --noEmit --pretty false --incremental false` — failed again on the pre-existing application errors listed in Testing and Quality Gates; no BE-0001 or BE-0002 file failed.
- `CI=1 pnpm lint` — failed because the pre-existing ESLint configuration is absent and `next lint` opened its setup prompt.
- `git diff --check` — passed.

**Migrations and data actions**

- None. No schema edit, migration, seed, reset, or application data write was performed.

**Security and privacy**

- The helper layer adds deterministic anonymous, `USER`, and `ADMIN` fixtures without using real credentials or personal data. Route tests continue to use mocked sessions, mocked Prisma calls, and the existing blocked-network test environment.

**Observability**

- No change. BE-0002 adds test-only helpers and route coverage, not a production backend path.

**Remaining issues**

- BE-0003 provider mocks and BE-0004 full CI quality gates remain incomplete. Repository-wide application TypeScript and lint failures remain under CTX-008.

### 2026-06-23 — BE-0003: Add provider mocks

**Status:** Complete

**Objective**

- Add reusable test-only mocks and fixtures for Paystack, Cloudinary, and Google Sheets so backend tests can cover provider success, timeout, invalid-response, and failure paths without real external calls.

**Actions taken**

1. Freshly read `PROJECT_CONTEXT.md`, `RULES.md`, `BACKEND_FIX_EPICS.md`, the complete Epic 0 requirements, and BE-0003 before implementation inspection.
2. Inspected `git status`, `lib/paystack.ts`, `lib/cloudinary.ts`, `app/api/webhooks/paystack/route.ts`, `app/api/storage/cloudinary/upload/route.ts`, `app/api/contact/route.ts`, `app/api/newsletter/route.ts`, `tests/helpers/routes.ts`, `tests/setup/environment.ts`, and `TESTING.md` to align the mock surface with the real provider entry points.
3. Preserved the pre-existing/user-owned `components/layout/header/navbar.tsx` and `prisma/schema.prisma` changes and unrelated untracked planning/context files.
4. Added `tests/helpers/providers.ts` with shared JSON-response helpers, timeout/failure builders, Paystack initialization/verification fixtures, signed webhook payload helpers, Cloudinary upload/delete fixtures, and Google Sheets append fixtures.
5. Added `tests/unit/lib/paystack.test.ts` to mock `fetch` against `lib/paystack.ts` and cover success, timeout, failure, and invalid-response behavior for Paystack adapter calls.
6. Added `tests/integration/app/api/webhooks/paystack/route.test.ts` to exercise a signed mocked Paystack webhook payload and invalid-signature rejection against the real webhook route with mocked Prisma.
7. Added `tests/integration/app/api/storage/cloudinary/upload/route.test.ts` to mock Cloudinary upload/delete behavior for the real upload route across success, timeout, invalid-response, and failure cases with mocked admin auth.
8. Added `tests/integration/app/api/google-sheets-routes.test.ts` to mock `googleapis` writes for the contact and newsletter routes across success, timeout, invalid-response, and failure cases while keeping rate limiting and IP extraction mocked.
9. Updated `TESTING.md` to document that provider fixtures live under `tests/helpers/providers.ts` and should be reused rather than re-created ad hoc.
10. Reviewed the task diff for scope, secrets, whitespace, and overlap with later epic tasks. No application runtime path, schema, migration, environment contract, log, metric, or audit behavior changed.
11. Updated BE-0003 status/evidence in `BACKEND_FIX_EPICS.md` and revised canonical testing, remediation-status, risks, and evidence sections in this document.

**Files changed**

- `tests/helpers/providers.ts` — added shared Paystack, Cloudinary, and Google Sheets fixtures and provider-error builders.
- `tests/unit/lib/paystack.test.ts` — added Paystack adapter mock coverage.
- `tests/integration/app/api/webhooks/paystack/route.test.ts` — added signed webhook payload coverage with mocked Prisma.
- `tests/integration/app/api/storage/cloudinary/upload/route.test.ts` — added mocked Cloudinary upload/delete route coverage.
- `tests/integration/app/api/google-sheets-routes.test.ts` — added mocked contact/newsletter Google Sheets route coverage.
- `TESTING.md` — documented reusable provider fixtures.
- `BACKEND_FIX_EPICS.md` — marked only BE-0003 complete and recorded evidence.
- `PROJECT_CONTEXT.md` — updated the canonical project state and this activity log.

**Commands and verification**

- `pnpm test tests/unit/lib/paystack.test.ts tests/integration/app/api/webhooks/paystack/route.test.ts tests/integration/app/api/storage/cloudinary/upload/route.test.ts tests/integration/app/api/google-sheets-routes.test.ts` — failed initially because the mocked `google.auth.GoogleAuth` implementation was not constructible; resolved by replacing the arrow implementation with a function-style constructor mock.
- `pnpm test tests/unit/lib/paystack.test.ts tests/integration/app/api/webhooks/paystack/route.test.ts tests/integration/app/api/storage/cloudinary/upload/route.test.ts tests/integration/app/api/google-sheets-routes.test.ts` — passed; four files and fifteen tests.
- `pnpm test` — passed; nine files and twenty-nine tests.
- `CI=1 pnpm test` — passed; nine files and twenty-nine tests in CI mode.
- `pnpm exec tsc --noEmit --pretty false -p tsconfig.test.json` — passed; test helper and provider-mock typing succeeded.
- `pnpm exec tsc --noEmit --pretty false --incremental false` — failed before the build completed because the repository `tsconfig.json` includes `.next/types/**/*.ts` and the generated files were absent at that moment.
- `CI=1 pnpm lint` — failed because the pre-existing ESLint configuration is absent and `next lint` opened its setup prompt.
- `pnpm build` — passed and built 47 pages/routes; it still skipped type/lint checks and logged the existing gallery/database fallback plus sandbox `fetch failed` messages during prerender.
- `pnpm exec tsc --noEmit --pretty false --incremental false` — failed again on the pre-existing application errors listed in Testing and Quality Gates; no BE-0001, BE-0002, or BE-0003 file failed.
- `git diff --check` — passed.

**Migrations and data actions**

- None. No schema edit, migration, seed, reset, or application data write was performed.

**Security and privacy**

- The provider-mock layer uses only synthetic fixtures, mocked sessions/auth, mocked Prisma, mocked Cloudinary, and mocked `googleapis`; no real provider credentials, webhook secrets, or personal data are embedded in test files.

**Observability**

- No change. BE-0003 adds test-only provider fixtures and coverage, not a production backend path.

**Remaining issues**

- BE-0004 full CI quality gates remain incomplete. Repository-wide application TypeScript and lint failures remain under CTX-008.

### 2026-12-25 — Admin and API plan, packages 0 to 5

Implemented [ADMIN_API_PLAN.md](ADMIN_API_PLAN.md) on `dev` from `ad6fc70`, uncommitted and undeployed. The full record of changed files, migrations, tests and rollback steps is in [ADMIN_API_IMPLEMENTATION.md](ADMIN_API_IMPLEMENTATION.md). In summary:

- the admin is reduced to Overview, Inbox, Volunteers, Donations, Traffic & SEO and Settings;
- one donation reporting definition;
- an enquiry inbox with a notification outbox and worker;
- read-only GA4 and Search Console reports;
- a registry-driven sitemap and a CI technical SEO test;
- gallery reader fixes;
- the CMS editors and their write APIs are retired.

## Glossary

| Term | CKSI meaning |
|---|---|
| App Router | Next.js filesystem routing under `app/`, including pages, layouts, server actions, and route handlers. |
| Server Component | Component rendered on the server by default; can safely query DB when kept server-only. |
| Client Component | `"use client"` component shipped to the browser for state/effects/events. |
| Reconciliation | Matching a Paystack result to the exact pending donation and applying an allowed state transition. |
| Idempotency | Repeating the same request/event produces one durable outcome rather than duplicates. |
| Compensation | Undoing a successful first external write when a later step fails, such as deleting an orphan Cloudinary upload. |
| N+1 | Repeated child queries per parent row; no obvious explicit loop exists, but some relation payloads are over-fetched. |
| PII | Personal data such as volunteer/donor names, email, phone, location, and free text. |
| Liveness | Minimal proof the process responds; should not disclose dependency/log details. |
| Readiness | Whether critical dependencies are available for traffic. |
| Audit event | Append-only record of who/system changed which entity, when, and with what outcome. |

## Evidence Index

### Governance and planning

- [`RULES.md`](RULES.md)
- [`BACKEND_AUDIT_CKSI.md`](BACKEND_AUDIT_CKSI.md)
- [`BACKEND_FIX_EPICS.md`](BACKEND_FIX_EPICS.md)
- [`DESIGN.md`](DESIGN.md)
- [`SETUP.md`](SETUP.md)

### Runtime/configuration

- [`package.json`](package.json), [`package-lock.json`](package-lock.json)
- [`next.config.mjs`](next.config.mjs)
- [`tsconfig.json`](tsconfig.json)
- [`tailwind.config.ts`](tailwind.config.ts)
- [`components.json`](components.json)
- [`app/layout.tsx`](app/layout.tsx)
- [`components/layout/main-layout.tsx`](components/layout/main-layout.tsx)
- [`middleware.ts`](middleware.ts)
- [`.env.example`](.env.example)

### Testing

- [`vitest.config.ts`](vitest.config.ts), [`tsconfig.test.json`](tsconfig.test.json)
- [`tests/helpers/auth.ts`](tests/helpers/auth.ts), [`tests/helpers/routes.ts`](tests/helpers/routes.ts), [`tests/helpers/assertions.ts`](tests/helpers/assertions.ts)
- [`tests/helpers/providers.ts`](tests/helpers/providers.ts)
- [`tests/setup/environment.ts`](tests/setup/environment.ts)
- [`tests/unit/helpers/backend-test-helpers.test.ts`](tests/unit/helpers/backend-test-helpers.test.ts)
- [`tests/unit/lib/paystack.test.ts`](tests/unit/lib/paystack.test.ts)
- [`tests/integration/app/api/donations/list/route.test.ts`](tests/integration/app/api/donations/list/route.test.ts)
- [`tests/integration/app/api/volunteer/route.test.ts`](tests/integration/app/api/volunteer/route.test.ts)
- [`tests/integration/app/api/webhooks/paystack/route.test.ts`](tests/integration/app/api/webhooks/paystack/route.test.ts)
- [`tests/integration/app/api/storage/cloudinary/upload/route.test.ts`](tests/integration/app/api/storage/cloudinary/upload/route.test.ts)
- [`tests/integration/app/api/google-sheets-routes.test.ts`](tests/integration/app/api/google-sheets-routes.test.ts)
- [`tests/unit/lib/security.test.ts`](tests/unit/lib/security.test.ts)
- [`tests/unit/test-environment.test.ts`](tests/unit/test-environment.test.ts)
- [`TESTING.md`](TESTING.md), [`.env.test.example`](.env.test.example)
- [`.github/workflows/backend-tests.yml`](.github/workflows/backend-tests.yml)

### Frontend

- [`DESIGN.md`](DESIGN.md)
- [`components/cksi/`](components/cksi): `site.css`, `site-header.tsx`, `site-footer.tsx`, `site-effects.tsx`, `route-map.ts`, `designed-content.ts`, `pages/`
- [`app/page.tsx`](app/page.tsx)
- [`app/admin/layout.tsx`](app/admin/layout.tsx)
- [`app/blog/`](app/blog), [`components/blog/`](components/blog)
- [`app/gallery/`](app/gallery)
- [`components/partnerships/partnership-form.tsx`](components/partnerships/partnership-form.tsx)
- [`components/contact/contact-form.tsx`](components/contact/contact-form.tsx)
- [`components/donate/donate-form.tsx`](components/donate/donate-form.tsx)
- [`components/volunteer/volunteer-form.tsx`](components/volunteer/volunteer-form.tsx)
- [`components/cookies/`](components/cookies)
- [`app/globals.css`](app/globals.css)

### Backend/auth/data

- [`app/api/`](app/api)
- [`actions/blog.ts`](actions/blog.ts)
- [`lib/auth.ts`](lib/auth.ts), [`lib/auth-helpers.ts`](lib/auth-helpers.ts)
- [`lib/prisma.ts`](lib/prisma.ts), [`lib/db/index.ts`](lib/db/index.ts)
- [`lib/db/`](lib/db)
- [`prisma/schema.prisma`](prisma/schema.prisma)
- [`prisma/seed.ts`](prisma/seed.ts), [`scripts/`](scripts)

### Providers and operations

- [`lib/paystack.ts`](lib/paystack.ts)
- [`lib/cloudinary.ts`](lib/cloudinary.ts)
- Paystack webhook and Cloudinary upload routes
- Contact/newsletter Google Sheets routes
- [`lib/monitoring/`](lib/monitoring)
- [`types/monitoring.ts`](types/monitoring.ts)

## When to Refresh This Document

- [ ] A route, page, Prisma model, provider, environment variable, or user role is added or removed.
- [ ] Authentication or authorization behavior changes.
- [ ] A backend-fix epic changes status.
- [ ] Logging, metrics, alerting, or admin operations behavior changes.
- [ ] Deployment, build, test, lint, or package-manager configuration changes.
- [ ] A major dependency is upgraded.
- [ ] A public page is added or removed, or the design system in `components/cksi/` changes.
