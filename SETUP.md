# CKSI website setup

For engineers running the site locally or configuring a deployment. Every
variable is listed by name, with a comment, in [.env.example](.env.example);
never commit real values.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in at least `DATABASE_URL`,
   `DIRECT_URL`, `NEXTAUTH_URL` and `NEXTAUTH_SECRET`. Use a development
   database, never production.
3. `npm run db:generate`, then `npm run db:deploy` to apply migrations.
4. Create an admin: `ADMIN_EMAIL=you@example.org ADMIN_NAME="Your Name"
   ADMIN_PASSWORD='<long password>' node scripts/create-admin.js`. Do not leave
   these variables in the deployed environment.
5. `npm run dev`, then sign in at `http://localhost:3000/admin/login`.

Leave SMTP, Bachs, Paystack, Google and Sheets variables empty locally unless
you are testing that integration with sandbox or test credentials. Admin →
Settings shows which services are configured. Testing is described in
[TESTING.md](TESTING.md).

## Admin area

| Screen | Purpose |
|---|---|
| Overview `/admin` | Outstanding work, then giving, applications, enquiries and a search summary for 7, 28 or 90 days |
| Inbox `/admin/inbox` | Contact and partnership messages (after the cutover below) |
| Volunteers `/admin/volunteers` | Applications and their status |
| Donations `/admin/donations` | Transactions, bank transfers and receipts |
| Traffic & SEO `/admin/insights` | Search Console, GA4, completions and technical SEO checks ([ANALYTICS.md](ANALYTICS.md)) |
| Settings `/admin/settings` | Staff alert mailbox, failed emails, service readiness |

Public content is published by engineers ([PUBLISHING.md](PUBLISHING.md)).

## Email

Receipts, enquiry acknowledgements and staff alerts use the same SMTP settings:
`EMAIL_SERVER_HOST`, `EMAIL_SERVER_PORT`, `EMAIL_SERVER_USER`,
`EMAIL_SERVER_PASSWORD`, `EMAIL_FROM` and the optional `EMAIL_REPLY_TO`.

Staff alerts go only to approved mailboxes in `CKSI_NOTIFICATION_RECIPIENTS`,
written as `label:address` pairs separated by commas, for example
`programmes:team@cksi.org,office:office@cksi.org`. The first is the default.
Settings lets an admin choose among these labels and records the change; it
never accepts a typed address. Alerts contain the reference and topic, never
the message.

## Scheduled jobs

Three protected endpoints do background work. Each accepts
`Authorization: Bearer $CRON_SECRET` (at least 16 characters) or a signed-in
admin, by GET or POST.

| Endpoint | Work | Suggested cadence |
|---|---|---|
| `/api/admin/jobs/send-notifications` | Enquiry and volunteer acknowledgements and staff alerts | Every 5 minutes |
| `/api/admin/jobs/send-receipts` | Donation receipts | Every 5 to 15 minutes |
| `/api/admin/jobs/reconcile-payments` | Recovers unfinished card checkouts with Bachs, covering webhooks that never arrived | Every 15 to 60 minutes |

The app also tries to send right after each submission. The schedule is the
backstop that retries failures (up to five attempts, with backoff of 1, 5, 15
and 60 minutes) and recovers work interrupted by a crash.

**No schedule is configured in this repository or confirmed on Vercel.** On
Vercel, set `CRON_SECRET` in the project, then add a cron configuration and
redeploy. With `vercel.json`:

```json
{
  "crons": [
    { "path": "/api/admin/jobs/send-notifications", "schedule": "*/5 * * * *" },
    { "path": "/api/admin/jobs/send-receipts", "schedule": "*/10 * * * *" },
    { "path": "/api/admin/jobs/reconcile-payments", "schedule": "*/30 * * * *" }
  ]
}
```

Vercel sends the `CRON_SECRET` bearer token automatically. Schedules more
frequent than daily need a paid Vercel plan; confirm the plan before relying
on them. To verify:

1. Watch the project's Cron Jobs page and function logs for 200 responses.
2. In Admin → Settings, "Scheduled jobs" should not report overdue emails.

## Contact intake cutover (Google Sheet → Inbox)

`CONTACT_INTAKE_MODE` decides where contact and partnership messages are
stored. `sheets` (the default) keeps writing to the Google Sheet. `inbox` saves
them in PostgreSQL, shows them in Admin → Inbox and sends an acknowledgement
and a staff alert. There is no double writing.

Before switching:

1. Deploy the migration `20261225090000_admin_inbox_notifications` (additive
   only) with `npm run db:deploy`, then the code.
2. Configure SMTP, `CKSI_NOTIFICATION_RECIPIENTS`, `CRON_SECRET` and the
   schedule above. Confirm the scheduler runs.
3. Send a test alert from Settings and confirm it arrives.

Switch:

4. Note the time, set `CONTACT_INTAKE_MODE=inbox` and redeploy.
5. Submit one contact and one partnership message from a staff address. Each
   should get a `CK-` reference, appear in the Inbox and produce one
   acknowledgement and one alert.
6. Keep the Google Sheet as the record of earlier messages. The Inbox shows
   the date its records start.

To roll back, set `CONTACT_INTAKE_MODE=sheets` and redeploy. New messages go
to the Sheet at once. Keep the Inbox tables and rows: they hold submitted
messages. Queued emails for saved messages still send when the job runs; to
pause them, remove the `send-notifications` cron entry. Reconcile any messages
received during the switch by comparing timestamps in the Sheet and the Inbox.
Enquiries are not deleted automatically; agree a retention period with CKSI.

## Payments

Bachs card donations, bank transfer details and the legacy Paystack webhook
are configured only through the environment. See the comments in
`.env.example`: `BACHS_*`, `SITE_URL`, `BANK_TRANSFER_DETAILS_CONFIRMED` and
`PAYSTACK_*`. Settings shows their mode without revealing secrets. Live card
checkout stays off until `BACHS_LIVE_CHECKOUT_APPROVED=true`.
