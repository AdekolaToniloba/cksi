import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig keeps JSX for Next.js; tests that read the curated page registry need it compiled.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // "server-only" throws outside React Server Components; tests run in Node.
      "server-only": fileURLToPath(new URL("./tests/setup/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Test files are chosen per project below (a root include would be merged into both).
    setupFiles: ["./tests/setup/environment.ts"],
    projects: [
      {
        extends: true,
        test: { name: "unit-and-api", include: ["tests/**/*.test.ts"], exclude: ["tests/integration/db/**"] },
      },
      {
        // Real-database files share outbox tables (receipts, notifications); run them one at a time.
        extends: true,
        test: { name: "database", include: ["tests/integration/db/**/*.test.ts"], fileParallelism: false },
      },
    ],
    coverage: {
      provider: "v8",
      // The HTML report is for local browsing; CI only needs the table and summary.
      reporter: process.env.CI ? ["text", "json-summary"] : ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      // Measure every backend source file, not only the ones tests happen to load.
      include: ["app/api/**/*.ts", "lib/**/*.ts", "actions/**/*.ts", "middleware.ts"],
      exclude: ["tests/**", "vitest.config.ts"],
      thresholds: {
        // Repository-wide floor for backend code; raise it as coverage grows.
        lines: 30,
        branches: 30,
        functions: 40,
        // Security- and payment-critical code must stay well covered.
        "lib/auth-helpers.ts": { lines: 75, branches: 75 },
        "lib/rate-limit.ts": { lines: 85, branches: 70 },
        "lib/utils/ip.ts": { lines: 95, branches: 80 },
        "app/api/webhooks/**/*.ts": { lines: 90, branches: 85 },
        "app/api/donations/**/*.ts": { lines: 85, branches: 70 },
      },
    },
  },
});
