# Public-site analytics

Set `NEXT_PUBLIC_GTM_ID=GTM-M57MXNNW` in the deployment environment, then rebuild
and redeploy. Next.js public environment variables are bundled at build time.
Missing or malformed IDs disable tracking. No analytics credentials are needed
in the browser beyond the public container ID.

The site loads GTM asynchronously after hydration and saved analytics consent,
only in production at `https://cksi.org`. Local development and preview domains
do not load it. The former direct Google Analytics loader has been removed.
Admin, API, authentication, donation-success and demo paths are excluded.
Withdrawal reloads the page to stop already-loaded SDKs; transitions into excluded
pages reset the document too. Recognized first-party GA/Clarity cookies are expired.
There is deliberately no unconditional noscript iframe: JavaScript-disabled
visitors cannot give consent through the current banner.

## Configure and publish the container

1. Create Data Layer Variables named `page_location`, `page_title`, and
   `page_referrer`, using the matching keys.
2. Create a Custom Event trigger for `cksi_analytics_ready`. Use it for the Google
   tag, once per page/document. Enter your GA4 measurement ID, set
   `send_page_view` to `false`, and set the page fields using the variables above.
3. Create a GA4 Event tag with event name `page_view` and a Custom Event trigger
   for `cksi_page_view`. Use the same page fields and measurement configuration.
   This event covers the initial page and Next.js client-side navigation.
4. Disable GA4 automatic history-based page views, form interactions, and site
   search collection. Do not add a second All Pages page-view tag. Ensure the
   initialization tag runs before the event tag (tag sequencing if needed).
5. Preview on the production origin after opting into analytics. Check that one
   page view is recorded per navigation, and none before consent or on excluded
   pages. Then publish the container version.

Only clean paths, titles, and sanitized referrers are explicitly queued by the
app. Query strings, donation tokens and form values are not queued. Tags can
still read the browser URL/DOM independently: audit their settings and never send
names, emails, phone numbers, donation references or form contents to analytics.
Advertising storage, user data and personalization stay denied independently
of the banner's targeting checkbox; advertising tags are not configured here.

## Consent banner scope

The cookie banner is not shown on `/admin` pages: they load no optional cookies
or tags. Every public page still asks for consent (`lib/cookies/banner-scope.ts`).

## Reports in the admin (Traffic & SEO)

`/admin/insights` reads aggregate reports on the server; nothing is added to the
browser and no tracking SDK is installed.

| Panel | Source | Settings | Access to grant |
|---|---|---|---|
| Site traffic | GA4 Data API (`lib/insights/ga4.ts`) | `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY` | Viewer on the GA4 property for the service account |
| Google Search | Search Console API (`lib/insights/search-console.ts`) | `GSC_SITE_URL` plus the same service account | Restricted user on the verified property |
| Recorded completions | PostgreSQL | none | none |

- **Scopes:** read-only (`analytics.readonly`, `webmasters.readonly`). Keep the
  Google Sheets service account and its write permission separate.
- **Caching and failures:** aggregates are cached per property and period for up
  to six hours. Each request has a 10-second timeout. A failed refresh shows the
  last report labelled "Stale"; with nothing cached the panel says the source is
  unavailable. Missing settings show "Connect Google Analytics" or "Connect
  Search Console", never zeros. Operations screens do not depend on Google.
- **What is never shown:** search terms, query strings, fragments, admin, API,
  authentication and payment-result paths. Pages are listed only when they
  resolve to a designed route or a historic `/blog` or `/gallery` slug
  (`lib/insights/paths.ts`).
- **Definitions:** GA4 period totals come from GA4 itself, so users are never
  added up across days; dates are in the property's time zone. Search Console
  uses final data on Pacific dates, with a window ending three days ago; totals
  come from a property-level query, not from adding up top pages. CKSI
  completions use Africa/Lagos dates. No visit is attributed to a gift,
  enquiry or application.

### Verify before trusting the numbers

1. Confirm the GTM container forwards `page_view` to the GA4 property named in
   `GA_PROPERTY_ID` (GTM preview, then GA4 Realtime or DebugView after opting
   in on cksi.org). A GTM ID alone does not prove this.
2. Open Traffic & SEO. A "Google refused access" message means the service
   account still needs Viewer or restricted-user access.
3. Compare one 28-day window with the GA4 and Search Console interfaces for the
   same dates. Small differences from GA4 thresholding are expected.

## Microsoft Clarity

Installing GTM does not install GA4 or Clarity automatically. Add Clarity only
after configuring its project, masking sensitive inputs/content, checking its
consent integration, and adding its documented network domains to the site's
Content Security Policy. Trigger it once on `cksi_analytics_ready`, never on
authentication/admin/payment-result pages. The app sends Clarity a denied
consent update on withdrawal if the Clarity SDK is present; initial granted
consent must be configured in the container integration. Review cookie/privacy
disclosures before publishing it. The current CSP has not been expanded for Clarity.

GTM preview may require additional documented preview-only CSP origins. The
production policy currently permits the GTM and Google Analytics collection
origins, not arbitrary tags. Check browser CSP errors when validating.

References: [Google consent mode](https://developers.google.com/tag-platform/security/guides/consent),
[GTM/GA Content Security Policy](https://developers.google.com/tag-platform/security/guides/csp).
