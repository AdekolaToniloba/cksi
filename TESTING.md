# Backend testing

CKSI uses Vitest for Node-based unit and integration tests.

## Commands

```bash
npm test
npm run test:watch
npm run test:coverage
```

Tests live under `tests/`. Shared test setup belongs in `tests/setup/`, and
backend unit tests mirror their application path under `tests/unit/`.
Reusable test helpers belong in `tests/helpers/`, including provider fixtures
and mocked payload builders. Test-only TypeScript configuration is defined in
`tsconfig.test.json`.

## Environment isolation

Vitest runs in `test` mode and loads `tests/setup/environment.ts` before test
modules. The setup blanks runtime database and provider credentials, disables
unmocked HTTP requests, and maps only these test-specific variables:

- `TEST_DATABASE_URL` to `DATABASE_URL`
- `TEST_DIRECT_URL` to `DIRECT_URL`

Credentials are set to an empty string rather than deleted. Prisma Client loads
the project `.env` for any variable that is unset when it is first imported, so
deleting them let real SMTP, payment and Google values back into tests.
`tests/unit/test-environment-dotenv.test.ts` guards this. If `TEST_DATABASE_URL`
is unset, `DATABASE_URL` is empty and database tests are skipped.

Copy `.env.test.example` to the ignored `.env.test.local` file when a local
integration test needs PostgreSQL. The guard rejects non-PostgreSQL URLs and
database names that do not contain `test`. Unit tests should mock repositories
and provider adapters and should not need any database URL or provider secret.
Paystack, Cloudinary, and Google Sheets mocks should reuse the shared fixtures
in `tests/helpers/providers.ts` instead of open-coding provider payloads in
each test file.

CI runs the sample service test without database credentials or external
provider credentials. A test that needs a provider must supply an explicit
mock; unmocked `fetch` calls fail.

## Database isolation and reset

Database integration tests must use a disposable database dedicated to the
current developer or CI job. Never point `TEST_DATABASE_URL` or
`TEST_DIRECT_URL` at production, staging, or a shared development database.

Apply committed Prisma migrations to the disposable database before the test
suite. Prefer transaction rollback for tests that stay on one connection. For
route tests that span connections, delete or truncate only the fixtures created
by that test in `afterEach`, respecting foreign-key order. CI should provision a
fresh database per job and discard it after the job.

Do not run `prisma migrate reset` automatically from the test command. A reset
is destructive and must remain an explicit action against a verified disposable
test database.

## Suites added for the admin and API work

| File | Covers |
|---|---|
| `tests/integration/db/donation-reporting.test.ts` | Confirmed-gift definition, per-currency totals, pagination, export and audit against a real database |
| `tests/integration/db/admin-receipts.test.ts` | Receipt retry under concurrency |
| `tests/integration/db/notifications.test.ts` | Enquiry intake, deduplication, rollback, staff routing, mail outage, retry limits, lost credentials, concurrent workers, expired claims, volunteer jobs, test alert |
| `tests/integration/db/gallery-readers.test.ts` | Gallery media counts, cover fallback, hidden media, outage versus absence |
| `tests/unit/lib/insights.test.ts` | GA4 and Search Console readers with `googleapis` mocked: path filter, cache, stale and unavailable states, timeouts |
| `tests/unit/lib/technical-seo.test.ts` | Route classification, shipped metadata, rendered internal links and local files |
| `tests/unit/admin-retired-editors.test.ts` | Redirects for old editor bookmarks; public readers kept |

Vitest runs two projects (`vitest.config.ts`): `unit-and-api` in parallel, and
`database` (`tests/integration/db/`) one file at a time, because those files
share the receipt and notification outbox tables. Run one with
`npx vitest run --project database`.

Mail in tests goes only to a fake transport and `@example.test` addresses.
Google APIs are always mocked. Vitest compiles JSX (`oxc.jsx` in
`vitest.config.ts`) so tests can load and server-render designed pages.

The CI order matches the release checks: `npm run db:generate`,
`npm run db:test:deploy`, `npm run typecheck`, `npm run lint`,
`npm run test:coverage`, `npm run build`.
