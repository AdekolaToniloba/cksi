// scripts/verify-money-backfill.js
//
// BASE-05 verification. Compares the legacy Float `amount` with the exact
// `amountMinor` on every donation and prints row counts and per-currency totals.
// Read-only. Exits non-zero if any row is unconverted or differs by more than
// half a minor unit.
//
//   DATABASE_URL=... node scripts/verify-money-backfill.js
const { PrismaClient } = require("@prisma/client");

async function main() {
  const prisma = new PrismaClient();
  try {
    const rows = await prisma.$queryRaw`
      SELECT
        UPPER("currency") AS currency,
        COUNT(*)::int AS rows,
        COUNT("amountMinor")::int AS converted,
        SUM(ROUND("amount"::numeric * 100))::text AS legacy_total_minor,
        SUM("amountMinor")::text AS exact_total_minor,
        COUNT(*) FILTER (
          WHERE "amountMinor" IS NOT NULL
            AND ABS("amount"::numeric * 100 - "amountMinor") > 0.5
        )::int AS mismatched
      FROM "Donation"
      GROUP BY UPPER("currency")
      ORDER BY 1`;

    let problems = 0;
    for (const row of rows) {
      const unconverted = row.rows - row.converted;
      const totalsMatch = row.legacy_total_minor === row.exact_total_minor;
      console.log(
        `${row.currency}: ${row.rows} rows, ${row.converted} converted, ` +
          `legacy total ${row.legacy_total_minor} minor units, exact total ${row.exact_total_minor ?? "n/a"}, ` +
          `${row.mismatched} mismatched rows`
      );
      if (unconverted > 0 || row.mismatched > 0 || !totalsMatch) problems += 1;
    }

    if (rows.length === 0) console.log("No donations found.");
    if (problems > 0) {
      console.error("Backfill needs review before the Float column can be retired.");
      process.exit(1);
    }
    console.log("Backfill verified: every row converted and totals match.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Verification failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
