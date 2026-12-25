// lib/payments/bachs/config.ts
//
// Server-only Bachs configuration. The environment is derived from the key
// prefix and mapped to fixed hosts, so a live key can never be sent to the
// sandbox (or the reverse) and no host comes from user input.
import "server-only";

export type BachsEnvironment = "SANDBOX" | "LIVE";

export type BachsConfig = {
  environment: BachsEnvironment;
  apiKey: string;
  apiBaseUrl: string;
  checkoutOrigin: string;
  webhookSecret: string | null;
  accountId: string | null;
  /** Card checkout may be offered. Live needs explicit approval (see below). */
  checkoutEnabled: boolean;
};

const HOSTS: Record<BachsEnvironment, { api: string; checkout: string }> = {
  SANDBOX: { api: "https://sandbox-api.bachs.io", checkout: "https://sandbox-checkout.bachs.io" },
  LIVE: { api: "https://api.bachs.io", checkout: "https://checkout.bachs.io" },
};

type EnvSource = Record<string, string | undefined>;

export class BachsConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BachsConfigError";
  }
}

export function getBachsConfig(env: EnvSource = process.env): BachsConfig {
  const apiKey = env.BACHS_API_KEY?.trim();
  if (!apiKey) throw new BachsConfigError("BACHS_API_KEY is not set");

  let environment: BachsEnvironment;
  if (apiKey.startsWith("sk_sandbox_")) environment = "SANDBOX";
  else if (apiKey.startsWith("sk_live_")) environment = "LIVE";
  else throw new BachsConfigError("BACHS_API_KEY must start with sk_sandbox_ or sk_live_");

  const declared = env.BACHS_ENVIRONMENT?.trim().toUpperCase();
  if (declared && declared !== environment) {
    throw new BachsConfigError(
      `BACHS_ENVIRONMENT is ${declared} but BACHS_API_KEY is a ${environment} key`
    );
  }

  const accountId = env.BACHS_ACCOUNT_ID?.trim() || null;
  if (accountId && !/^acct_[A-Za-z0-9]+$/.test(accountId)) {
    throw new BachsConfigError("BACHS_ACCOUNT_ID must look like acct_...");
  }

  // Live card checkout stays off until CKSI's fundraising use, verification and
  // card capabilities are approved by Bachs (REMEDIATION_PLAN.md, Phase 3).
  const checkoutEnabled =
    environment === "SANDBOX"
      ? env.BACHS_CHECKOUT_ENABLED?.trim() !== "false"
      : env.BACHS_LIVE_CHECKOUT_APPROVED?.trim() === "true";

  return {
    environment,
    apiKey,
    apiBaseUrl: HOSTS[environment].api,
    checkoutOrigin: HOSTS[environment].checkout,
    webhookSecret: env.BACHS_WEBHOOK_SECRET?.trim() || null,
    accountId,
    checkoutEnabled,
  };
}

/**
 * Trusted public origin for return URLs; never derived from request headers.
 * Bachs refuses non-public return URLs ("localhost is not allowed"), so local
 * card testing needs SITE_URL set to a public address (a Vercel preview or a
 * tunnel to localhost).
 */
export function getSiteOrigin(env: EnvSource = process.env): string {
  const raw = env.SITE_URL?.trim() || env.NEXT_PUBLIC_SITE_URL?.trim() || env.NEXTAUTH_URL?.trim();
  if (!raw) throw new BachsConfigError("SITE_URL (or NEXT_PUBLIC_SITE_URL) is not set");

  const url = new URL(raw);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new BachsConfigError("SITE_URL must use https outside localhost");
  }
  return url.origin;
}
