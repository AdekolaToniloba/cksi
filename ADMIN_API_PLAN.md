# CKSI admin and API implementation plan

**For Claude Code · Planning document · No application changes made**

CKSI engineers will continue to design and publish the homepage, events, photography, films, stories, press, programmes and people in the repository. Staff need to see who needs a response, review volunteer applications, reconcile donations and understand how people find CKSI. Build around those tasks.

## 1. Scope and acceptance

- Preserve the approved public site, including URLs, navigation, photography, captions, crops, hero rotation, gallery viewing, article layouts and mobile behaviour. Allow invisible changes to form payloads, accurate submission feedback and search metadata. No page builder, content editor, image migration or new publishing workflow.
- Keep Next.js, Prisma, PostgreSQL, NextAuth, the existing mail transport, payment processing and consent controls. Avoid a new service, analytics warehouse, queue broker, charting suite or CRM. Reuse the installed `googleapis` and `nodemailer` packages.
- Ship the operational work independently of any migration of old published articles and events. An unresolved historic URL blocks retiring that reader only.
- Work from the current working tree. Read [RULES.md](RULES.md), [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), [DESIGN.md](DESIGN.md), [TESTING.md](TESTING.md) and relevant remediation notes. Preserve unrelated edits and untracked assets. Keep private Drive references and design review directories out of Git.

**Done means** an administrator can open one screen, see outstanding work, read a new family enquiry even if SMTP failed, follow up by email, update a volunteer, check donations by currency, and see verified traffic and search reports or an honest connection status. An engineer can add a new album without an admin account or a CMS.

## 2. The six destinations

| Sidebar | Route | First screen and actions |
|---|---|---|
| Overview | `/admin` | Unanswered enquiries, pending applications, unverified transfers and failed mail first. Each count opens the corresponding filtered list. Then show confirmed giving, applications, enquiries and a search summary. |
| Inbox | `/admin/inbox` | Newest first, topic, status, date range, pagination. Open a message, see contact details and delivery status, launch the staff mail client, mark in progress, resolve or reopen. |
| Volunteers | `/admin/volunteers` | Restore the existing page to navigation. Keep application details, capacity, status changes, search and pagination. |
| Donations | `/admin/donations` | Transactions, Bank transfers and Receipts as tabs. Keep the existing transfers URL. Separate currency totals, status/date filters, pagination, export, transfer review and receipt failures. |
| Traffic & SEO | `/admin/insights` | Trends, top public pages, Google Search performance and last refresh. Link to source reports for deeper investigation. |
| Settings | `/admin/settings` | Choose the alert mailbox from configured addresses. Show mail failures, integration readiness and safe operational status. |

Use the current admin shell and components. Keep sign-in outside the shell. Prefer short tables, accessible labels, visible focus, text summaries for charts and mobile-friendly details. Give each panel independent loading, empty, stale and unavailable states. Remove all fabricated records and fallback numbers. A legitimate zero requires a successful query.

## 3. Keep hand-crafted publishing intact

The [curated registry](components/cksi/designed-content.ts) currently defines seven albums and two stories. [Gallery](app/gallery/page.tsx) and [Blog](app/blog/page.tsx) also list published database records. Some older detail URLs can remain reachable even if filtered out of those listings.

1. **Inventory before removal.** Compare the route registry, current links, sitemap, public database slugs and legacy media references. Use an authorised read-only inventory or a sanitised export. Record URL, publication state, destination, asset dependencies and proposed action. Include direct links. If the database is unavailable, retain the public readers and mark the inventory incomplete. Never expose drafts or publish an unreviewed export.
2. **Remove editing separately.** Retire admin creation, editing, upload and publishing controls and corresponding writes once consumers are accounted for. Remove CMS links and shortcuts. Keep historic public reads working. Do not delete Cloudinary objects, database tables, old migrations or existing records in this project.
3. **Choose per published URL.** Keep the original path for distinct content. For a proven duplicate, use a permanent redirect to the matching designed page and list only its canonical URL in the sitemap. Check dates, titles and media first. In particular the walk's source slug says 2025 and its curated description says 2024. Never redirect on a similar slug alone.
4. **While database events remain**, fix the cover fallback in [lib/gallery.ts](lib/gallery.ts) to support detail `mediaItems`, list `featuredMedia` and no cover. Count all published images and videos by type independently of the single preview image. Prevent hidden media being reused as a cover. Distinguish an unavailable source from an absent event. Test historical Cloudinary photos and video playback with the actual response headers.
5. **Optional final retirement.** After all unique published items have code-owned equivalents and parity checks pass, remove unused dynamic queries and routes, retain redirects and update sitemap, search, pagination and related links. If valuable legacy content remains, keep one small read-only adapter. Preserve a documented withdrawal procedure for local assets, thumbnail variants, Cloudinary references and cached copies.

Document how engineers add content using [the route map](components/cksi/route-map.ts), page components, assets, the curated registry, listing entries, metadata and link checks. Verify the new components and all referenced files under `public/cksi` are included in a clean build. Never bulk-stage the working tree.

## 4. API boundaries

Retain working URLs where possible. Use authenticated server-rendered reads and shared server functions for the new admin views. Server actions must enforce the same admin checks as route handlers. Do not create duplicate JSON endpoints just to let the server call itself.

| Disposition | Surface | Implementation |
|---|---|---|
| Keep | `/api/auth/[...nextauth]`, admin login and middleware | Preserve role checks. Authorise every private read, mutation, export and retry on the server. |
| Adapt | `POST /api/contact` | Single intake for contact and partnerships. Save to Inbox and schedule both messages atomically. Preserve the existing response contract. |
| Keep | `POST /api/volunteer`, admin GET on the same path, `/api/volunteer/[id]`, `/api/volunteer/metrics` | Retain validation, duplicate protection, filters and existing status workflow. Queue acknowledgements for newly accepted applications only. Review unused delete behaviour separately. |
| Keep | `POST /api/newsletter` | Continue the existing Sheets signup independently. Attribute the directory form accurately, retaining support for old sources. No mailing campaign manager. |
| Keep | `/api/donations/{checkout,status,transfer-notification}`, `/api/webhooks/bachs` | Preserve payment checks, provider callbacks, status tokens and transfer notice semantics. |
| Improve | `/api/donations/{list,export}`, `/api/admin/donations/transfers`, its confirm and reject handlers | Use one reporting definition for list, export and overview. Preserve manual matching, receipts and audit trail. |
| Keep | `/api/admin/jobs/{send-receipts,reconcile-payments}`, `/api/admin/{health,metrics}` | Verify scheduling. Keep process metrics for diagnostics only. They reset between processes. |
| Add | `POST /api/admin/jobs/send-notifications` | One bounded worker for enquiry and volunteer mail. Follow the existing protected job pattern in [send-receipts](app/api/admin/jobs/send-receipts/route.ts). |
| Add internally | Admin server reads and actions | Overview totals, inbox list/detail/status, failed-mail retry, insights and settings. Validate filters and page sizes. Never cache private records in shared public responses. |
| Retire | `/admin/{homepage,media,blog,gallery}` and descendants | Remove sidebar items, editors, shortcuts and obsolete imports. Provide a simple transition for old staff bookmarks. |
| Retire after caller checks | `/api/{hero,homepage}` and ID routes, `/api/admin/gallery/events` and descendants, `/api/storage/cloudinary/upload`, [actions/blog.ts](actions/blog.ts) | Remove unused CMS handlers and upload dependencies. Preserve delivery of assets still referenced by public pages. |
| Replace | `/api/admin/stats/{blog,gallery,programs,donations}` | Replace the four dashboard requests with one typed server-side overview query service. Remove old routes after switching callers. |
| Conditional | `/api/gallery/events` and slug route, database blog readers | Retain until section 3 is satisfied or public reads use an equivalent shared service and no callers remain. |
| Preserve compatibility | `/api/donations/{create,verify}`, `/api/webhooks/paystack` | Keep disabled checkout responses and legacy reconciliation until historical obligations and provider callbacks are verified closed. Never reactivate old checkout. |

Before removing an endpoint, record known callers, tests, monitoring and any replacement. Search repository references and check external usage where available. Do not remove a still-used API merely because the navigation changed.

## 5. Messages and confirmation emails

**Recommended default:** PostgreSQL is the staff inbox. CKSI chooses where a short alert goes. Staff read the full message after signing in and reply from their normal email client. The sender receives an acknowledgement. No threaded email client, mailbox import or inbound email integration.

### Small additive data model

| Proposed change | Fields and behaviour |
|---|---|
| `Enquiry` | ID, source form, validated topic, existing contact fields and message, status, created/updated/resolved timestamps, optional unique submission key. Index status/date and topic/date. Use NEW, IN_PROGRESS, RESOLVED. |
| `NotificationDelivery` | Link to exactly one enquiry or volunteer, message kind, unique event key, state, attempts, next attempt, claim expiry, accepted timestamp and sanitised error code. Resolve content from the record. Avoid duplicating message bodies. Index due work. |
| `NotificationPreference` | One row holding the selected approved mailbox identifier, changed by and timestamp. Default to the configured primary mailbox when no row exists. Use the existing admin audit log for changes. If only one mailbox is configured, show it read-only. |

Keep `Volunteer`, `Donation`, `PaymentAttempt`, `ReceiptDelivery` and related finance models. Define handling of deleted or withdrawn source records so queued alerts are cancelled. Restrict access to staff, avoid personal data in logs and agree an enquiry retention period with CKSI before automatic deletion.

### Submission contract

1. Extend [contact validation](lib/validations/contact.ts) and both form clients with optional structured source and topic. Preserve old `subject` payloads. Capture testing, counselling, family support, donations, volunteering, partnerships, press and general as distinct topics. Avoid parsing free text or duplicating topic lines. No new health questions.
2. Keep rate limits, add duplicate-submit protection for retries of the same submission and preserve the volunteer 24-hour rule. A fresh intentional enquiry must still be accepted. Save the record and unique mail jobs in a single database transaction. Return success after commit. If the write fails, show a retry state and the existing alternative contact method.
3. Move contact and partnership intake off the mandatory Sheets write once staff can see the inbox. Preserve historical Sheets and document the cutover date. No automatic import or double-writing. Leave the separate newsletter integration intact.
4. Run the worker on a short recurring schedule, for example every five minutes. Reuse [SMTP transport](lib/mail/transport.ts) and the [receipt worker](lib/receipts/sender.ts) patterns. Claim rows atomically, recover expired claims, use bounded batches and backoff, stop after five attempts and surface failures for an audited retry. Keep donation receipt processing separate. An SMTP acceptance is not proof of inbox delivery. Document possible duplicate delivery after a worker crash.
5. Use fixed templates with plain text and escaped HTML. Send from CKSI with the configured staff reply address. Never include an enquiry body, personal health details or donor data in alert emails, logs or analytics. Staff links require login. Restrict test emails to approved destinations and use a fake transport in tests.

| Trigger | Visitor | CKSI |
|---|---|---|
| Contact or partnership accepted | “Thank you for contacting CKSI. We’ve received your message.” Include a short reference and reply address. | Generic alert and authenticated inbox link. |
| Volunteer application accepted | Confirmation of receipt with no promise of approval. | Alert linking to the application. |
| Bank notice submitted | Acknowledge pending review in the UI. | Show the pending item in Transfers. |
| Donation confirmed | Existing receipt rules only. | Update confirmed totals once. |

The inbox records manual follow-up status. Opening the email app does not prove a reply was sent. If SMTP fails, staff can still act on the original submission. Never tell someone to resubmit a saved message because notification delivery failed.

## 6. Real reporting in the app

**Overview** should answer “Who needs attention today?” before showing trends. Show all outstanding work regardless of date filter. Default trends to the last 28 complete days with 7, 28 and 90 day choices and a comparison to the previous equal period. Use Africa/Lagos boundaries for CKSI records, store instants in UTC and label each external source's dates separately. Show absolute change if a prior value was zero.

| Measure | Definition |
|---|---|
| Needs attention | All NEW and IN_PROGRESS enquiries, PENDING volunteers, UNVERIFIED transfer notices, payment attempts under REVIEW_REQUIRED, failed notifications and failed receipts. Link each to a matching filter, including a review filter in Donations. |
| Enquiries | Count accepted records by creation date and topic. Show the inbox start date, since historic Sheets entries are outside this count. |
| Applications | Count distinct saved applications by creation date. For that cohort show current status and capacity. |
| Confirmed gifts | Count each COMPLETED donation once using its confirmation date. Include verified manual transfers and live card gifts. Exclude sandbox attempts, pending notices, failures and retries. Show unclassified historical records separately until reconciled. |
| Amount raised | Sum exact `amountMinor` separately for each currency. Never add NGN and USD. Flag missing exact amounts or confirmation dates for reconciliation. Keep legacy rows visible and explain any exclusion. Share filters and totals across reports, paginated records and exports. |
| Mail | Pending, accepted by SMTP and failed by kind. Separate receipt and notification counts. Surface overdue queued jobs and last known worker activity when available. |

Test a fixture containing ₦10,000, $50, a duplicate provider event, a sandbox payment and an unverified transfer. Expect two confirmed gifts with two separate currency totals. Verify exports and the second page with more than 20 records. Reuse [currency rules](lib/money.ts) for client and server validation. Replace the definitive charge claim based solely on `?cancelled=1` with neutral copy. Preserve the verified status flow.

### Traffic & SEO

The current [GTM integration](lib/analytics/gtm.ts) handles consent-aware page views. Verify that its container really forwards those events to the intended GA4 property before trusting any count. A GTM ID alone does not establish reporting access.

| Source | Show in admin | How to obtain it |
|---|---|---|
| GA4 | Active users, sessions, page views, top public pages and traffic channels. | Server-only [GA4 Data API reports](https://developers.google.com/analytics/devguides/reporting/data/v1/basics). Use compatible reports for period totals, daily trends and breakdowns. Do not sum daily unique users. |
| Google Search Console | Web search clicks, impressions, click-through rate, average position and leading landing pages. | [Search Analytics query](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) with read-only access to the verified property. Use final data, Pacific dates, aggregate totals and separate page breakdowns. Do not derive totals from top rows or average daily positions. |
| Application | Accepted enquiries, applications and confirmed gifts. | PostgreSQL. These are actual completions. Do not infer which Google visitor became a donor or patient. |
| Technical SEO | Indexable route coverage, missing metadata, duplicate canonical URLs, broken internal links and missing local assets. | Run checks in CI against the route registry, rendered pages and generated sitemap. Expose the dated summary in Insights if an authenticated build report is available. Sitemap inclusion does not mean indexed. |

Fetch reports on demand behind admin authentication. Cache only aggregate results by property and date range for up to six hours. Bound provider timeouts and isolate failures. Show source, reporting window, data-through date where available, last fetch time and connection state. Label stale data explicitly. A missing property should say “Connect Search Console”, never “0 clicks”. Operations must remain usable during a Google outage.

Keep [ANALYTICS.md](ANALYTICS.md) consent and route exclusions. No extra tracking SDK. Exclude query strings, message contents, raw search terms, email addresses, medical details, identifiers and payment references from reports and tracking. Use public, approved paths only. No invented SEO score or attribution.

Update [the public page registry](lib/public-seo.ts) and [sitemap](app/sitemap.ts) to include Press, the four programme detail pages, seven curated albums and two curated stories. Generate from shared registries so additions are picked up. Retain distinct published legacy URLs. Exclude drafts, redirects, admin, API, directory and noindex utility pages. Check canonical metadata, social previews, robots directives and internal links.

## 7. Settings and configuration

Use one compact page. Staff can select an approved alert destination, inspect failures and retry failed deliveries. Keep other controls deployment-managed. Distinguish “Configured”, “Verified”, “Unavailable” and “Not configured”. A present variable is insufficient evidence of a working integration.

| Area | Configuration and access |
|---|---|
| Staff routing | Proposed server-only `CKSI_NOTIFICATION_RECIPIENTS` maps stable labels to approved CKSI addresses. Set a primary label. Validate selection on the server and audit changes. Route both contact and volunteer alerts here. Missing routing must be visible and recoverable without losing submissions. |
| Mail | Reuse `EMAIL_SERVER_HOST`, `EMAIL_SERVER_PORT`, `EMAIL_SERVER_USER`, `EMAIL_SERVER_PASSWORD`, `EMAIL_FROM`, `EMAIL_REPLY_TO`. Show sender, reply address and masked destination. Keep credentials server-only. |
| Payments and bank | Keep [Bachs configuration](lib/payments/bachs/config.ts), webhook verification, account binding, live approval, [confirmed bank details](lib/donations/bank-details.ts) and `BANK_TRANSFER_DETAILS_CONFIRMED` in restricted configuration. Show mode and masked account status only. No browser edits to bank details, keys or activation flags. |
| Authentication and service access | Keep NextAuth, existing ADMIN roles, database access, job credentials, rate limiting and provider secrets deployment-managed. Never return secrets to the browser. Audit operational changes using `AdminAuditEvent`. |
| Analytics and SEO | Reuse `NEXT_PUBLIC_GTM_ID`, `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY`. Propose `GSC_SITE_URL` for the exact verified Search Console property. Grant the reporting identity read-only access to each property. Keep Sheets write permissions separate. |
| Other services | Retain newsletter Sheets configuration and any required historic media delivery. Keep scheduler credentials in `CRON_SECRET`. Document the actual scheduler, cadence and verification for notifications, reconciliation and receipts. |

Update only example settings and setup documentation in the implementation branch. Never invent values, log sensitive payloads, or activate a live provider from a test. No staff email address was specified in the brief.

## 8. Implementation order for Claude Code

Each work package should be independently reviewable. Keep unrelated working-tree changes intact. Record changed files, migrations, test results, outstanding provider access and rollback steps after each package.

| Order | Deliverable | Exit check |
|---|---|---|
| 0 | Inventory routes, callers, content and integrations. Capture public screenshots and baseline tests. | Know which published URLs and assets need protection. Record pre-existing failures separately. |
| 1 | Reduce admin navigation, restore Volunteers, replace fake stats with typed operational queries, fix donation totals, filters and pagination. Add only functional links as each screen ships. | Dashboard and exports reconcile against seeded records. No demo fallback. |
| 2 | Add enquiry, notification and preference migrations, Inbox, Settings, forms and worker. Verify the scheduler before cutting over from contact Sheets. | Submit contact, partnership and volunteer fixtures. Check deduplication, mail outage, retries and staff routing. A saved record remains actionable. |
| 3 | Ship Traffic & SEO, sitemap coverage and technical checks. | Confirm read-only reports against matching source windows when access exists. Missing access yields an explicit setup state. |
| 4 | Remove CMS screens and redundant writes, then remove only proven-unused dependencies. Retain or migrate historical readers per section 3. | Public routes, search, media and layouts remain intact. No working admin route depends on retired editors. |
| 5 | Verify release and document operations. | Clean build, regression evidence, scheduler checks, rollback instructions and remaining external setup recorded. |

### Tests and release safeguards

- Follow [CI](.github/workflows/backend-tests.yml) with a disposable test database. Run `npm run db:generate`, `npm run db:test:deploy`, `npm run typecheck`, `npm run lint`, `npm run test:coverage` and `npm run build`. No production credentials, live payments or real recipients in tests.
- Cover anonymous, ordinary user and admin permissions on all private actions and reads. Test invalid topic, duplicate submission, transaction rollback, concurrent workers, failed SMTP, lost credentials, stale analytics, retry limits, repeated provider callbacks, currency separation, manual confirmation and failed job recovery.
- Compare public desktop and mobile screenshots and exercise navigation, homepage cycling, the seven albums, their viewers and films, both designed stories, legacy content, forms, donation status and newsletter. Check keyboard access and mobile staff workflows.
- Deploy additive migrations before dependent code. Keep old Sheets history and a cutover timestamp. On rollback preserve accepted database messages, pause or drain the new worker intentionally and reconcile any submissions taken during fallback. Avoid sending acknowledgements twice. Restore previous routes from the last release if necessary. No destructive schema cleanup in this scope.
- Update [SEO.md](SEO.md), [ANALYTICS.md](ANALYTICS.md), [SETUP.md](SETUP.md), [TESTING.md](TESTING.md) and [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) to match shipped behaviour. Record any provider or deployment checks that could not be completed.

## Copy into Claude Code

> Implement the scoped backend and admin changes in ADMIN_API_PLAN.md in order, starting with the baseline and inventory. Keep public design and engineer-led publishing intact. Preserve all existing work, historic URLs, submitted records and payment processing. Use small reviewable changes with tests after each package. Continue independent work if provider credentials or historic content inventories are unavailable. Report those gaps, keep the relevant readers working and never fabricate metrics. Do not deploy, contact real recipients, change production configuration or delete production data. Finish with a route change list, configuration checklist, test evidence and rollback notes.
