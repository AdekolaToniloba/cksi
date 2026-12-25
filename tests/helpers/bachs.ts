import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export const TEST_BACHS_ENV = {
  BACHS_API_KEY: "sk_sandbox_test_key_for_vitest_only",
  BACHS_WEBHOOK_SECRET: "whsec_test_secret_for_vitest_only",
  BACHS_ACCOUNT_ID: "acct_TestAccount123",
  SITE_URL: "https://cksi.example.com",
};

type EventFixture = "collection-succeeded" | "collection-failed" | "checkout-expired";

/** A captured sandbox event (tests/fixtures/bachs), with chosen overrides. */
export function bachsEvent(
  fixture: EventFixture,
  overrides: { id?: string; organization_id?: string; data?: Record<string, unknown> } = {}
) {
  const event = JSON.parse(
    readFileSync(path.join(process.cwd(), "tests/fixtures/bachs", `${fixture}.event.json`), "utf8")
  ) as { id: string; organization_id: string; data: Record<string, unknown> };

  return {
    ...event,
    id: overrides.id ?? event.id,
    organization_id: overrides.organization_id ?? TEST_BACHS_ENV.BACHS_ACCOUNT_ID,
    data: { ...event.data, ...overrides.data },
  };
}

export function signBachsPayload(
  rawBody: string,
  secret: string = TEST_BACHS_ENV.BACHS_WEBHOOK_SECRET,
  timestamp: number = Math.floor(Date.now() / 1000)
) {
  const v1 = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return `t=${timestamp},v1=${v1}`;
}
