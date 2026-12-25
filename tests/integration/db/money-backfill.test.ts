import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/prisma";

// Runs against the isolated test database only (TEST_DATABASE_URL, whose name
// must contain "test"); skipped when none is configured, e.g. in CI.
const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

function readBackfillSql(): string {
  const migrationsDir = path.join(process.cwd(), "prisma/migrations");
  const folder = readdirSync(migrationsDir).find((name) => name.endsWith("_payments_foundation"));
  if (!folder) throw new Error("payments_foundation migration not found");

  const sql = readFileSync(path.join(migrationsDir, folder, "migration.sql"), "utf8");
  const start = sql.indexOf('UPDATE "Donation"');
  return sql.slice(start, sql.indexOf(";", start) + 1);
}

const PREFIX = `backfill_test_${Date.now()}_`;

describe.skipIf(!hasTestDatabase)("BASE-05 money backfill (real database)", () => {
  afterAll(async () => {
    await prisma.donation.deleteMany({ where: { paymentReference: { startsWith: PREFIX } } });
    await prisma.$disconnect();
  });

  it("converts legacy Float amounts to exact minor units and leaves unknown currencies for review", async () => {
    const cases = [
      { amount: 2500, currency: "NGN", expected: 250000n },
      { amount: 19.99, currency: "USD", expected: 1999n },
      { amount: 0.1 + 0.2, currency: "USD", expected: 30n }, // 0.30000000000000004
      { amount: 1234567.89, currency: "NGN", expected: 123456789n },
      { amount: 100.005, currency: "ngn", expected: 10001n }, // half rounds away from zero
      { amount: 50, currency: "GHS", expected: null }, // not NGN/USD: left for review
    ];

    await prisma.donation.createMany({
      data: cases.map((testCase, index) => ({
        donorEmail: "backfill@example.com",
        amount: testCase.amount,
        currency: testCase.currency,
        paymentReference: `${PREFIX}${index}`,
      })),
    });

    await prisma.$executeRawUnsafe(readBackfillSql());

    const rows = await prisma.donation.findMany({
      where: { paymentReference: { startsWith: PREFIX } },
      orderBy: { paymentReference: "asc" },
      select: { paymentReference: true, amountMinor: true, provider: true },
    });

    expect(rows.map((row) => row.amountMinor)).toEqual(cases.map((testCase) => testCase.expected));
    expect(rows.every((row) => row.provider === "PAYSTACK")).toBe(true);
  });

  it("does not overwrite amounts that are already exact", async () => {
    await prisma.donation.create({
      data: {
        donorEmail: "backfill@example.com",
        amount: 999, // deliberately inconsistent legacy value
        amountMinor: 12345n,
        currency: "NGN",
        paymentReference: `${PREFIX}exact`,
      },
    });

    await prisma.$executeRawUnsafe(readBackfillSql());

    const row = await prisma.donation.findUnique({ where: { paymentReference: `${PREFIX}exact` } });
    expect(row?.amountMinor).toBe(12345n);
  });
});
