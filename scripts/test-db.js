// scripts/test-db.js
//
// Runs a Prisma command against the isolated TEST database only:
//
//   node scripts/test-db.js migrate deploy
//   node scripts/test-db.js migrate status
//
// It reads TEST_DATABASE_URL / TEST_DIRECT_URL from .env.test.local (or the
// shell), refuses any database whose name does not contain "test", and refuses
// the host configured as DATABASE_URL in .env, so it cannot touch production.
const { existsSync, readFileSync } = require("node:fs");
const { spawnSync } = require("node:child_process");

function readEnvFile(path) {
  if (!existsSync(path)) return {};
  const values = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match) values[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return values;
}

function assertTestDatabase(name, value, productionHost) {
  if (!value) throw new Error(`${name} is not set (see .env.test.example).`);
  const url = new URL(value);
  const database = url.pathname.replace(/^\//, "");
  if (!database.toLowerCase().includes("test")) {
    throw new Error(`${name} must point at a database whose name contains "test" (got "${database}").`);
  }
  if (productionHost && url.hostname.replace("-pooler", "") === productionHost) {
    throw new Error(`${name} uses the same host as the production DATABASE_URL.`);
  }
  return `${url.hostname}/${database}`;
}

const testEnv = { ...readEnvFile(".env.test.local"), ...process.env };
const productionUrl = readEnvFile(".env").DATABASE_URL;
const productionHost = productionUrl ? new URL(productionUrl).hostname.replace("-pooler", "") : null;

const databaseUrl = testEnv.TEST_DATABASE_URL;
const directUrl = testEnv.TEST_DIRECT_URL || databaseUrl;

try {
  const target = assertTestDatabase("TEST_DATABASE_URL", databaseUrl, productionHost);
  assertTestDatabase("TEST_DIRECT_URL", directUrl, productionHost);
  console.log(`Using test database ${target}`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/test-db.js <prisma arguments>");
  process.exit(1);
}

const result = spawnSync("npx", ["prisma", ...args], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: databaseUrl, DIRECT_URL: directUrl },
});
process.exit(result.status ?? 1);
