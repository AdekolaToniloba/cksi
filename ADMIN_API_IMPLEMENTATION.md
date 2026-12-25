# Admin and API implementation log

Record of the work packages in [ADMIN_API_PLAN.md](ADMIN_API_PLAN.md), started
2026-12-25 on `dev` at `ad6fc70`. Nothing here has been deployed. No production
configuration, data, recipients or providers were touched. Tests ran against a
local disposable PostgreSQL database with a fake mail transport.

Each package lists changed files, migrations, tests, outstanding external access
and rollback steps. Final route, configuration and rollback summaries are at the
end of this file.

## Package 0: baseline and inventory

- **Added:** [CONTENT_INVENTORY.md](CONTENT_INVENTORY.md), covering routes, published database URLs, API callers, integrations, baseline results and existing issues.
- **Migrations:** none. **Code changes:** none.
- **Baseline:** typecheck, lint (0 errors, 53 warnings), 36 files / 432 tests, build (71 pages) all passed. 32 public routes were captured at desktop and mobile widths.
- **Gaps:** no authorised read-only database access, so the inventory covers published URLs from the live public site only. No scheduler is configured.
- **Rollback:** delete the document.

## Package 1: navigation, overview and donation reporting

Changes:

- **Navigation** ([app/admin/layout.tsx](app/admin/layout.tsx)): Overview, Volunteers and Donations only. Volunteers is back in the menu. Blog, Gallery, Media and Homepage links are gone from the menu; their pages stay reachable until Package 4. Active state now covers sub-pages, and the mobile menu button opens the menu (before, it opened an empty sheet).
- **Overview** ([app/admin/page.tsx](app/admin/page.tsx)): server-rendered behind `requireAdminAuth()`. The invented demo figures are gone. It shows the outstanding-work counts (pending volunteers, unverified transfers, card payments held for review, failed receipts), each linking to a filtered list, then confirmed giving per currency and applications for the last 7, 28 or 90 complete Lagos days against the previous equal period. Each panel loads and fails on its own, and a failed query reads "unavailable", never 0.
- **Shared reporting definition** ([lib/admin/donation-reporting.ts](lib/admin/donation-reporting.ts)): one filter parser, one `where` builder, one definition of a confirmed gift and one per-currency summary. Overview, the Donations page, `/api/donations/list` and `/api/donations/export` all use it.
  - A confirmed gift is COMPLETED, has an exact `amountMinor` and a `confirmedAt`, and was not paid through a SANDBOX checkout.
  - COMPLETED legacy rows without an exact amount or confirmation date are counted separately as "needs reconciliation".
- **Donations** now has three tabs:
  - Transactions ([app/admin/donations/page.tsx](app/admin/donations/page.tsx)): status, currency, Lagos date-range and "held for review" filters in the URL; per-currency totals; 20 rows per page; a working CSV export that reuses the filters.
  - Bank transfers: same URL `/admin/donations/transfers`, tabs added.
  - Receipts (new, [app/admin/donations/receipts/](app/admin/donations/receipts)): outbox by status with masked recipients. "Retry" re-queues a failed receipt; it is admin-checked and audited.
- **Volunteers:** the page is now a server component that checks the admin role and honours `?status=`. The existing client UI moved unchanged to [components/admin/volunteers/volunteers-manager.tsx](components/admin/volunteers/volunteers-manager.tsx).
- **APIs:**
  - `/api/donations/list` now validates filters (400 on bad input), returns `meta.confirmedTotals[]` per currency and `needsReconciliation`, and no longer returns the mixed-currency `total_raised`.
  - `/api/donations/export` uses inclusive Lagos dates. Before, `endDate=YYYY-MM-DD` excluded that whole day. It now adds currency-correct amount, classification and environment columns, sends `Cache-Control: private, no-store`, and records an `AdminAuditEvent` (`donation.export`) for every export.
- **Removed:** `/api/admin/stats/{blog,gallery,programs,donations}`. Their only caller was the old dashboard.
- **Server-action guard** ([lib/admin/actions.ts](lib/admin/actions.ts)): `requireAdminForAction()` uses the same database-backed role check as `requireAdminAuthAPI()`, which is now exported as `checkAdmin()` from [lib/auth-helpers.ts](lib/auth-helpers.ts).
- **Public copy:** donors returning with `?cancelled=1` now see neutral copy rather than "you were not charged" ([components/donate/donate-form.tsx](components/donate/donate-form.tsx)).

Other details:

- **Migrations:** none.
- **Tests added:**
  - [tests/unit/lib/admin/reporting.test.ts](tests/unit/lib/admin/reporting.test.ts): Lagos periods, filters, classification, formatting.
  - [tests/unit/lib/admin/actions.test.ts](tests/unit/lib/admin/actions.test.ts): action guard for anonymous, user, revoked and admin callers; retry action; unavailable counts.
  - [tests/integration/db/donation-reporting.test.ts](tests/integration/db/donation-reporting.test.ts): the plan's fixture, run through real reconciliation and the real list and export routes. It gives two confirmed gifts with separate ₦10,000 and $50 totals; the duplicate event counts once; sandbox, the unverified notice and the legacy row are excluded; 25 records give a page 2 of 5; the export matches and is audited.
  - [tests/integration/db/admin-receipts.test.ts](tests/integration/db/admin-receipts.test.ts): concurrent retry queues once and is audited.
- **Tests updated:** the list and export route tests (new contract), and the authorization inventory (stats routes removed).
- **Gates:** typecheck clean in a clean tree (stale `.next/types` in the working tree still name the deleted routes; they regenerate on the next build). Lint 0 errors. 40 files / 461 tests passed. Build passed. Admin screens checked at 1440 px and 390 px with synthetic data.
- **Rollback:** restore the files listed above from `ad6fc70`. No data or schema changes. An `AdminAuditEvent` row written by an export can stay.

## Package 2: Inbox, notifications and Settings

Changes:

- **Migration** [20261225090000_admin_inbox_notifications](prisma/migrations/20261225090000_admin_inbox_notifications/migration.sql): additive only. It adds `Enquiry`, `NotificationDelivery` (an outbox for enquiry and volunteer emails) and `NotificationPreference` (one row holding the chosen staff-alert label), plus five enums. CHECK constraints require each delivery to belong to exactly one enquiry or one volunteer, and attempts to be non-negative. No existing table or row changes. Applied to the local test database only.
- **Contact intake** ([app/api/contact/route.ts](app/api/contact/route.ts), [lib/enquiries/intake.ts](lib/enquiries/intake.ts)):
  - `CONTACT_INTAKE_MODE` selects storage. The default, `sheets`, keeps today's Google Sheet behaviour; the topic label now fills column F when the form sends a topic.
  - `inbox` stores the message in PostgreSQL with a `CK-XXXXXXXX` reference, then queues an acknowledgement and a staff alert in the same transaction.
  - There is no dual write. Switch modes only after the scheduler below is verified.
  - A repeated `submissionKey` returns the original record instead of creating a duplicate.
- **Forms:**
  - Contact and partnership forms send a structured `topic`, a `source` and a per-submission `submissionKey`. They no longer prepend a "Topic:" line to the message.
  - Older payloads (`subject` only) are still accepted.
  - The directory newsletter form reports source `directory`.
- **Volunteer applications** ([app/api/volunteer/route.ts](app/api/volunteer/route.ts)) queue an acknowledgement and a staff alert inside the existing transaction. A duplicate application queues nothing.
- **Worker** ([lib/notifications/worker.ts](lib/notifications/worker.ts)):
  - **Claiming:** jobs are claimed with `FOR UPDATE SKIP LOCKED`. A claim lasts 5 minutes, and an expired claim is recovered.
  - **Retries:** up to 5 attempts, with backoff of 1, 5, 15 and 60 minutes. Delivery is at least once.
  - **Content:** each email is built from its source record when sent, so deleting the record cancels its queued email.
  - **Error codes:** only sanitised codes are stored, never addresses or message text.
  - **When it runs:** right after each submission (`runAfterResponse`), and through `/api/admin/jobs/send-notifications` (GET or POST, with the cron secret or an admin session).
- **Staff alerts** ([lib/notifications/recipients.ts](lib/notifications/recipients.ts)):
  - Recipients come only from `CKSI_NOTIFICATION_RECIPIENTS`.
  - Settings stores a label, never an address, and the change is audited.
  - Alerts contain the reference, topic and an admin link, never the message.
- **Inbox** ([app/admin/inbox/](app/admin/inbox)):
  - **List:** "Needs a response", New, In progress, Resolved and All tabs, with topic and Lagos date filters and pagination.
  - **Detail page:** shows the message, a reply-by-email link, and status changes, which are audited and set or clear `resolvedAt`.
  - **Before the cutover:** the Inbox shows when its records start; earlier messages stay in the Sheet.
- **Settings** ([app/admin/settings/](app/admin/settings)):
  - **Alert mailbox:** choice of staff-alert mailbox.
  - **Test alert:** sent only to the selected approved mailbox, and audited.
  - **Email counts:** queued, accepted and failed counts per email type, including receipts.
  - **Failed emails:** listed with an audited retry.
  - **Service readiness:** SMTP, alert routing, intake mode, scheduler, Bachs and bank details. Each service is labelled Verified, Configured, Unavailable or Not configured.
- **Overview:** an Enquiries panel, plus attention items for enquiries needing a response and failed notifications.
- **Navigation:** Inbox and Settings added.
- **Cookie banner:** hidden on `/admin` only ([lib/cookies/banner-scope.ts](lib/cookies/banner-scope.ts)). Admin pages were already excluded from analytics, and the banner covered half the screen on mobile. Public pages are unchanged.
- **Test isolation fix (pre-existing defect):** Prisma Client loads the project `.env` for any variable that is not set when it is first imported. The test setup deleted provider variables, so Prisma refilled them with real values. The setup now blanks them to `""` instead. [tests/unit/test-environment-dotenv.test.ts](tests/unit/test-environment-dotenv.test.ts) guards this. See "Incident" below.

Other details:

- **Tests added:**
  - [tests/unit/lib/notifications.test.ts](tests/unit/lib/notifications.test.ts): the contact submission contract, recipient configuration, templates and intake helpers.
  - [tests/integration/db/notifications.test.ts](tests/integration/db/notifications.test.ts): 13 tests against PostgreSQL with a fake mail transport. They cover:
    - saving an enquiry and its jobs atomically, a retried submission, partnership and legacy payloads, and invalid topics;
    - the one-source CHECK constraint;
    - alert routing that never includes the message;
    - a mail outage through five attempts, then audited retry, and audited status changes;
    - lost credentials and missing routing;
    - two concurrent workers, and recovery of an expired claim;
    - volunteer jobs, and their cancellation on delete;
    - the test alert, which goes only to the selected mailbox and is audited.
  - [tests/unit/lib/analytics/cookie-banner-scope.test.ts](tests/unit/lib/analytics/cookie-banner-scope.test.ts).
- **Tests updated:** volunteer route (queued jobs), authorization inventory (send-notifications job), test environment.
- **Gates:**
  - Lint 0 errors.
  - 44 files / 504 tests passed; unit tests also pass with no test database.
  - Coverage thresholds met (lines 56.9%).
  - The isolated build passed.
  - Inbox, enquiry detail and Settings were checked at 1440 px and 390 px with synthetic data and no mail transport.
- **Configuration needed before switching to `inbox`:**
  - `CKSI_NOTIFICATION_RECIPIENTS`
  - SMTP (already used for receipts)
  - `CRON_SECRET`
  - A schedule calling `/api/admin/jobs/send-notifications`, for example every 5 minutes.
  - Then a test alert from Settings, and one test enquiry from a staff address.
- **Rollback:**
  - Set `CONTACT_INTAKE_MODE=sheets`, or leave it unset, and the contact form returns to the Sheet at once.
  - Code: restore the listed files.
  - The migration is additive. Leave its tables in place, because they hold submitted records; dropping them would delete enquiries.
- **Gaps:** no scheduler is configured in the repository or on Vercel. Enquiry retention needs a CKSI decision; nothing deletes enquiries automatically.

### Incident: one test email accepted by the real SMTP relay

Because of the `.env` defect above, the "lost credentials" integration test ran once with the real `EMAIL_*` values loaded. That run probably had one acknowledgement accepted by the production SMTP relay, addressed to `ada_<run id>@example.test`. `.test` is a reserved domain that cannot be delivered, so no person received it. The relay may log a bounce. Nothing else was sent: the worker only sends to addresses in synthetic records. The defect is now fixed and guarded by a test.

A related finding: the isolated build tree copied the project `.env`. Builds made before this was found inlined the production GTM container ID, so local screenshot runs may have recorded a few `localhost` page views in production analytics. The build script now excludes real env files.

## Package 3: Traffic & SEO, sitemap coverage, technical checks and gallery readers

Changes:

- **Traffic & SEO** ([app/admin/insights/page.tsx](app/admin/insights/page.tsx)), added to the menu between Donations and Settings. It has a 7/28/90 day picker and four panels, each loading and failing on its own:
  - **Google Search** ([lib/insights/search-console.ts](lib/insights/search-console.ts)): clicks, impressions, CTR and average position against the previous equal period, plus daily clicks and leading landing pages.
    - Final data on Pacific dates; the window ends three days ago, and the "data through" date is shown.
    - Totals come from a query with no dimensions, never from adding top rows or averaging daily positions.
    - Search terms are never requested.
  - **Site traffic** ([lib/insights/ga4.ts](lib/insights/ga4.ts)): active users, sessions and page views from GA4's own period totals (users are never summed across days), daily views, top public pages and sessions by channel. Dates are in the property's time zone.
  - **Recorded completions:** enquiries, applications and confirmed gifts from PostgreSQL on Lagos dates, labelled as not attributed to traffic.
  - **Technical SEO:** registry checks for this deployment, counts of historic published records and a sitemap link. It notes that link, asset, canonical and noindex checks run in CI.
- **Report rules** ([lib/insights/report.ts](lib/insights/report.ts)):
  - Server-only reads with a read-only service-account scope and a 10-second timeout.
  - Aggregates are cached in memory per property and period for up to 6 hours. A failed refresh shows the last good report labelled "Stale"; with nothing cached, the panel says the source is unavailable. Failures are never cached.
  - Only sanitised codes are stored (ACCESS_DENIED, TIMEOUT and similar), never provider messages.
  - Missing settings show "Connect Search Console" or "Connect Google Analytics" with steps, never zeros.
- **Path rules** ([lib/insights/paths.ts](lib/insights/paths.ts)):
  - Only paths that pass the analytics exclusions and resolve to a designed route or a historic `/blog`/`/gallery` slug are shown.
  - Query strings, fragments, other hosts, admin, API and payment-result pages are dropped.
- **Overview:** a Google Search summary panel that reuses the same cached report.
- **Shared SEO registry** ([lib/seo-registry.ts](lib/seo-registry.ts)): designed indexable routes come from `PUBLIC_PAGES` plus `CURATED_ALBUMS` and `CURATED_STORIES`. Utility routes are listed in `EXCLUDED_ROUTES` with reasons.
  - Press and the four programme pages now take their metadata from `PUBLIC_PAGES`, with identical text.
  - Album and story pages use shared title helpers, with the same formats as before.
  - [components/cksi/route-map.ts](components/cksi/route-map.ts) exports `CKSI_ROUTE_PATHS`.
- **Sitemap** ([app/sitemap.ts](app/sitemap.ts)): now 27 designed pages, adding Press, 4 programmes, 7 albums and 2 stories. Every published historic post and event keeps its own URL. Directory, demo, payment-result, admin and API paths are excluded.
- **CI technical SEO test** ([tests/unit/lib/technical-seo.test.ts](tests/unit/lib/technical-seo.test.ts)):
  - Every designed route is indexable or deliberately excluded, and is served by a real `app/` page.
  - The metadata each indexable route actually ships has a unique title, its own canonical, matching `og:url`, indexing and an existing local preview image. Excluded pages are noindex.
  - Every designed page, plus the header and footer, is server-rendered. Every internal link must resolve to a designed route, and every local file must exist under `public/`. The test guards against checking nothing, and a deliberately removed image made it fail.
  - Vitest now compiles JSX ([vitest.config.ts](vitest.config.ts), `oxc.jsx`) so the curated registry can be loaded.
- **Gallery readers (plan §3.4)** ([lib/gallery-data.ts](lib/gallery-data.ts), [lib/gallery.ts](lib/gallery.ts)):
  - **No self-fetch:** public pages and both `/api/gallery/events` routes share one server read; the site no longer fetches its own API through `NEXT_PUBLIC_SITE_URL`.
  - **Counts:** published images and videos are counted by type with `groupBy`. Before, the list reported 1 image for a 12-image event and never any videos.
  - **Covers:** a stored cover that points at hidden media is ignored, then the first published image is used, then no cover. `getEventCoverImage` accepts list entries, detail records and records with no image; before, a detail record without a cover threw.
  - **Outages:** a database failure now throws (the gallery shows its existing "could not load" state, and an event page shows an error) instead of looking like "no events" or a 404. JSON routes return 500 for an outage and 404 for absence.
  - **Caching and order:** reads are cached for 60 seconds and `/gallery` keeps its 60-second refresh. Event order is unchanged.

Other details:

- **Migrations:** none.
- **Tests added:**
  - [tests/unit/lib/insights.test.ts](tests/unit/lib/insights.test.ts): 12 tests, with `googleapis` fully mocked. They cover the path filter, the six-hour cache, stale and unavailable states, timeouts, error sanitising, setup states, read-only scopes, equal comparison windows, final data with no search-term dimension, and totals that are not derived from rows.
  - [tests/integration/db/gallery-readers.test.ts](tests/integration/db/gallery-readers.test.ts): 5 tests against PostgreSQL covering counts, hidden covers, video-only events, drafts, JSON routes, and outage versus absence.
  - Technical SEO: 5 tests.
  - Sitemap: 2 tests added for the coverage list and for historic URLs kept beside curated ones.
- **Gates:**
  - Typecheck clean.
  - Lint 0 errors, with no warnings in new files.
  - 47 files / 528 tests passed.
  - Coverage thresholds met (lines 61.9%).
  - The isolated build passed.
  - The served sitemap lists the 27 designed URLs.
  - All 32 public routes return 200 at desktop and mobile widths, and their screenshots match the baseline pixel for pixel, except:
    - The admin login page: the cookie banner is now hidden, as intended.
    - `/donate`: the preview ran without Bachs or bank settings, so it shows the existing "card payments are temporarily unavailable" state. This is a configuration difference, not a code change.
- **Not verified:** no live Google read was made. The deployment's GA4 and Search Console access, the GTM-to-GA4 forwarding and the exact Search Console property are unconfirmed. The panels' data layout was exercised through tests with fixture responses, not seen with real data.
- **Configuration:**
  - `GSC_SITE_URL` (new): the exact verified property.
  - Existing `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL` and `GA_PRIVATE_KEY`.
  - Give the service account Viewer on the GA4 property and restricted access in Search Console.
- **Rollback:** restore the listed files. Without the Google settings, the page only shows setup states. The gallery change can be reverted on its own by restoring `lib/gallery.ts`, the two gallery API routes and `app/gallery/page.tsx`.
- **Existing issues found, not changed:**
  - A missing `/blog/<slug>` or `/gallery/<slug>` returns HTTP 200 with the not-found design and `noindex`. The root `loading.tsx` streams before `notFound()` runs.
  - The cookie banner links to `/privacy` and `/terms`, which do not exist.

## Package 4: retire CMS screens and redundant writes

Callers were checked before anything was removed: repository references, tests and the inventory in [CONTENT_INVENTORY.md](CONTENT_INVENTORY.md). Every removed file was tracked and unchanged since `ad6fc70`, so `git checkout ad6fc70 -- <path>` restores any of them.

| Removed | Callers before removal | Replacement |
|---|---|---|
| `/admin/blog`, `/admin/blog/new`, `/admin/blog/edit/[id]` | Retired admin menu only | Engineers publish in code ([PUBLISHING.md](PUBLISHING.md)) |
| `/admin/gallery` and `/admin/gallery/events/**` (new, view, edit, upload) | Retired admin menu only | Same |
| `/admin/media`, `/admin/homepage` | Retired admin menu only | Same; the homepage is a designed page |
| `actions/blog.ts` (create, update, delete) | Blog editor screens; guard tests | None needed |
| `GET/POST /api/hero`, `PUT/DELETE /api/hero/[id]`, `GET/POST /api/homepage`, `PUT /api/homepage/[id]` | `/admin/homepage` only. No public page read them. | None needed |
| `/api/admin/gallery/events/**` (events and media CRUD) | Gallery editor screens only | None needed |
| `POST/DELETE /api/storage/cloudinary/upload` | Gallery upload and media screens only | None needed. Existing Cloudinary URLs keep being served by Cloudinary. |
| `components/blog/{blog-form,post-actions,tiptap-editor}.tsx`, `components/media-upload.tsx`, `lib/db/homepage.ts`, `utils/validation.ts`, `types/blogs.ts` | Only the removed files above (`types/blogs.ts` had no users at all) | None needed |

Other changes and details:

- **Kept:**
  - The public readers `/blog/[slug]`, `/gallery/[slug]` and `/api/gallery/events{,/[slug]}`.
  - The `HomepageContent`, `HeroCarousel`, `BlogPost`, `GalleryEvent` and `GalleryMedia` tables and rows, all migrations, every Cloudinary object, and `lib/cloudinary.ts`. That file was already unused, but it documents the account setup needed for any future withdrawal.
- **Old bookmarks** ([next.config.mjs](next.config.mjs)): `/admin/{homepage,media,blog,gallery}` and everything under them return a temporary 307 redirect to `/admin?notice=publishing`. That page shows a short notice and is still behind the admin sign-in.
- **Docs:** [PUBLISHING.md](PUBLISHING.md) explains how engineers add pages, albums and stories, run the checks, handle historic records, and withdraw local assets, Cloudinary media or whole records.
- **Tests:**
  - Removed the Cloudinary upload route tests, the blog action guard tests and the retired endpoints' authorisation-inventory entries.
  - Added [tests/unit/admin-retired-editors.test.ts](tests/unit/admin-retired-editors.test.ts) for the redirects, the absence of editors and the presence of the public readers.
  - The suite is now 47 files / 458 tests. The drop from 528 is the removed tests only.
- **Gates:**
  - Typecheck clean; lint 0 errors.
  - All tests pass; coverage thresholds met (lines 65.3%).
  - The isolated build passed.
  - The served build sends retired editor URLs to the notice, the retired APIs return 404, and `/api/gallery/events` returns 200.
  - All 32 public routes return 200 at both widths and match the Package 3 screenshots pixel for pixel.
- **Follow-up (not done):** `@tiptap/*` (5 packages), `@cloudinary/react`, `@cloudinary/url-gen` and `react-dropzone` are now unused. `cloudinary` is used only by `lib/cloudinary.ts`. Removing them means changing `package-lock.json` and `node_modules`, so that is left for a separate dependency change.
- **Rollback:** `git checkout ad6fc70 -- <paths above>`, then remove the `redirects()` block. There are no data changes.

## Package 5: release verification and documentation

- **Docs updated to match the shipped code:**
  - [SEO.md](SEO.md): the registry, the sitemap's 27 designed URLs, the technical SEO test and the known gaps.
  - [ANALYTICS.md](ANALYTICS.md): the banner scope, the Traffic & SEO sources, access and rules, and how to verify GTM-to-GA4 forwarding.
  - [SETUP.md](SETUP.md): rewritten, because it still described Supabase. It now covers local setup, email routing, scheduled jobs with a Vercel cron example, the contact intake cutover and rollback, and payments configuration.
  - [TESTING.md](TESTING.md): why credentials are blanked rather than deleted, the new suites and the sequential database project.
  - [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md): admin pages, APIs, server actions, data flows, environment variables and an activity-log entry.
- **Existing defect fixed during release verification:**
  - The receipt worker ([lib/receipts/sender.ts](lib/receipts/sender.ts)) could send a donor the same receipt twice. A claimed row stayed `PENDING` with its attempt counted, so a second worker that read the table after the claim could claim it again.
  - The existing "two workers" test passed or failed depending on timing. A new deterministic test reproduced two copies on every run before the fix.
  - Fix: a claimed row now counts as in flight and is retried only 10 minutes after its claim (`RECEIPT_CLAIM_TTL_MS`). The claim also checks `updatedAt`. There is no schema change.
  - A second new test shows a receipt whose worker crashed after claiming it is recovered after that window.
- **Test isolation:** database integration files share the receipt and notification outboxes, so a worker in one file could pick up another file's rows. [vitest.config.ts](vitest.config.ts) now has two projects:
  - `unit-and-api`, 40 files, run in parallel;
  - `database`, 7 files, run one at a time.
- **Final gates:** run in the plan's CI order against the disposable local database `cksi_adminplan_test`.

| Check | Result |
|---|---|
| `npm run db:generate` | pass |
| `npm run db:test:deploy` | pass, no pending migrations |
| `npm run typecheck` (clean isolated tree) | pass |
| `npm run lint` | 0 errors, 16 warnings (baseline: 53), none in new files |
| `npm run test:coverage` | 47 files, 460 tests, all pass, thresholds met (lines 65.2%, baseline 52.1%). The full suite passed three times in a row after the isolation change. |
| `npm run build` (isolated tree, no real env files) | pass |
| Public routes | 32 of 32 return 200 at desktop and mobile widths. Screenshots match the baseline except `/admin/login` (cookie banner removed on admin pages) and `/donate` (preview had no Bachs or bank settings). |

## Release summary

### Route changes

| Route | Change |
|---|---|
| `/admin` | Rewritten: outstanding work, trends, search summary. No demo data. Shows the publishing notice when `?notice=publishing` is set. |
| `/admin/inbox`, `/admin/inbox/[id]` | **New** |
| `/admin/insights` | **New** (Traffic & SEO) |
| `/admin/settings` | **New** |
| `/admin/donations` | Rewritten: filters, per-currency totals, pagination, export |
| `/admin/donations/receipts` | **New** |
| `/admin/donations/transfers` | Same URL; tabs added |
| `/admin/volunteers` | Server wrapper, back in the menu, honours `?status=` |
| `/admin/{blog,gallery,media,homepage}/**` | **Removed**; 307 redirect to `/admin?notice=publishing` |
| `POST /api/contact` | Same response contract plus `reference` in inbox mode. Accepts `topic`, `source` and `submissionKey`; old payloads still work. |
| `POST /api/volunteer` | Also queues acknowledgement and staff alert |
| `GET /api/donations/list` | Validated filters (400 on bad input); `meta.confirmedTotals[]` and `needsReconciliation`; `total_raised` removed |
| `GET /api/donations/export` | Shared filter, inclusive Lagos dates, new columns, `no-store`, audited |
| `GET /api/gallery/events{,/[slug]}` | Same paths, shared reader, correct counts; 500 for an outage, 404 for absence |
| `GET/POST /api/admin/jobs/send-notifications` | **New** (cron secret or admin) |
| `/api/admin/stats/{blog,donations,gallery,programs}` | **Removed** |
| `/api/hero{,/[id]}`, `/api/homepage{,/[id]}`, `/api/admin/gallery/events/**`, `/api/storage/cloudinary/upload` | **Removed** |
| `/sitemap.xml` | Adds Press, 4 programmes, 7 albums and 2 stories; historic records kept |
| Public pages | No URL removed, redirected or redesigned |

### Configuration checklist (production; nothing has been changed)

1. Deploy the additive migration `20261225090000_admin_inbox_notifications` (`npm run db:deploy`) before the code.
2. Set `CRON_SECRET` and add the schedules in [SETUP.md](SETUP.md); confirm the Vercel plan allows them, then confirm 200s in the cron logs.
3. Set `CKSI_NOTIFICATION_RECIPIENTS` to approved CKSI mailboxes (`label:address,...`). No staff address was given in the brief.
4. Confirm the SMTP settings (already used for receipts); send a test alert from Settings.
5. Only then set `CONTACT_INTAKE_MODE=inbox` and follow the cutover steps. Until then the contact form keeps writing to the Google Sheet.
6. Set `GSC_SITE_URL` to the exact verified Search Console property. Give the `GA_CLIENT_EMAIL` service account restricted access there and Viewer on the GA4 property.
7. Verify that the GTM container forwards `page_view` to `GA_PROPERTY_ID` (see [ANALYTICS.md](ANALYTICS.md)).
8. Optional: remove `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` from the deployment (no consumer). Keep the Cloudinary keys for engineer-led withdrawals.
9. Agree an enquiry retention period with CKSI.

### Rollback

- **Contact intake:** set `CONTACT_INTAKE_MODE=sheets` and redeploy; new messages go back to the Sheet at once. Keep the Inbox tables.
- **Notifications:** remove the `send-notifications` cron entry to pause emails. Queued rows stay and can be retried later.
- **Code:** redeploy the previous release, or `git checkout ad6fc70 -- <paths>` for any file listed in Packages 1 to 4. Every deleted file was unchanged since `ad6fc70`.
- **Database:** the migration is additive; do not drop its tables, because they hold submitted records. No existing table, row, migration or Cloudinary object was changed or deleted.
- **Receipt worker fix:** revert `lib/receipts/sender.ts` on its own if needed (no data impact).

### Gaps and items needing access

- **No live provider was exercised.** GA4 and Search Console access, GTM-to-GA4 forwarding and the exact Search Console property are unverified; Traffic & SEO shows setup or unavailable states until they are confirmed.
- **No scheduler is configured** in the repository or confirmed on Vercel; receipts, payment recovery and notifications depend on one.
- **No authorised read-only production database access.** The content inventory covers published URLs read from the live public site only. Drafts and unpublished records were not inventoried.
- **Production runs an older release**: the live `/sitemap.xml` returned 404 during the inventory.
- **Duplicate checks need CKSI:** the Red Umbrella Walk's database date (2025-06-21) conflicts with the curated album (22 June 2024); no historic URL was redirected.
- **Existing issues not changed:**
  - Missing `/blog/<slug>` or `/gallery/<slug>` returns HTTP 200 (noindex not-found design).
  - The cookie banner links to `/privacy` and `/terms`, which don't exist.
  - The volunteer POST returns the full record and logs the email address.
  - Draft blog posts render outside production.
- **Unused packages:** `@tiptap/*`, `@cloudinary/react`, `@cloudinary/url-gen` and `react-dropzone` are left installed, because removing them means editing `package-lock.json` and `node_modules`.
- **Incident:** one test acknowledgement was probably accepted by the real SMTP relay, addressed to a reserved, undeliverable `@example.test` address. Local screenshot runs may also have sent a few `localhost` page views to production analytics. Details and the fixes are under Package 2.
- **Nothing is committed.** The git index is empty; review and stage files by name. `.DS_Store` at the repository root is not part of this work and should not be committed.
