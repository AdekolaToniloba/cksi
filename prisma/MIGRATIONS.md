# Database migrations

`prisma/migrations/0_init` is the baseline: the full schema as `prisma/schema.prisma` defined it when migration history started (2026-09-27). Every later schema change is a new, reviewed migration created with `npm run db:migrate` (development only) and applied everywhere else with `npm run db:deploy`.

Never use `db:push` or `db:reset` against a shared or production database. Never reset production to establish history.

## New, empty database (developers, CI, test databases)

```bash
DATABASE_URL=... DIRECT_URL=... npm run db:deploy
```

## Existing database created before migrations (production, older environments)

The existing database must be marked as already having the baseline, but only after proving it matches. Do this once per database:

1. **Back up the database** (for Neon, create a branch or snapshot first).
2. **Compare the live schema with the baseline.** This reads the database and changes nothing:

   ```bash
   npx prisma migrate diff \
     --from-url "$DIRECT_URL" \
     --to-schema-datamodel prisma/schema.prisma \
     --script
   ```

   An empty script (or only comments) means they match. If it prints SQL, stop: the live database has drifted from `schema.prisma`. Decide which side is correct, update `schema.prisma` and regenerate `0_init` if needed, and repeat. Do not continue while the diff is non-empty.
3. **Record the baseline as applied** without running it:

   ```bash
   npx prisma migrate resolve --applied 0_init
   ```

4. **Confirm:** `npm run db:status` reports the database is up to date.

From then on, deploy schema changes with `npm run db:deploy` as part of the release, after a backup.
