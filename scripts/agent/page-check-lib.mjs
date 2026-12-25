// scripts/agent/page-check-lib.mjs
//
// The decisions page-check.mjs makes, kept free of Chrome so they can be unit
// tested: argument parsing, cookie parsing, redirect classification,
// screenshot names and the exit code.

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const USAGE =
  "usage: node scripts/agent/page-check.mjs [--base url] [--widths 1440,375] [--shots dir] [--full] [--count substr] [--concurrency n] [--timeout ms] [--settle ms] [--login] <path>...";

export class UsageError extends Error {}

/** Parses command-line arguments. Throws UsageError on anything malformed. */
export function parseArgs(args) {
  const opts = { base: "http://localhost:3000", widths: [1440, 375], shots: null, full: false, count: [], concurrency: 3, timeout: 15000, settle: 750, login: false, help: false };
  const paths = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const next = () => {
      const v = args[++i];
      if (v === undefined || v.startsWith("--")) throw new UsageError(`${a} needs a value`);
      return v;
    };
    const whole = (min) => {
      const v = next();
      if (!/^\d+$/.test(v) || Number(v) < min) throw new UsageError(`${a} takes a whole number of at least ${min} (got "${v}")`);
      return Number(v);
    };
    if (a === "--base") opts.base = next().replace(/\/$/, "");
    else if (a === "--widths") {
      const raw = next().split(",");
      if (!raw.every((w) => /^[1-9]\d*$/.test(w.trim()))) throw new UsageError(`--widths takes positive whole numbers, e.g. 1440,375 (got "${raw.join(",")}")`);
      opts.widths = raw.map(Number);
    } else if (a === "--shots") opts.shots = next();
    else if (a === "--full") opts.full = true;
    else if (a === "--count") opts.count.push(next());
    else if (a === "--concurrency") opts.concurrency = whole(1);
    else if (a === "--timeout") opts.timeout = whole(1);
    else if (a === "--settle") opts.settle = whole(0);
    else if (a === "--login") opts.login = true;
    else if (a === "-h" || a === "--help") opts.help = true;
    else if (a.startsWith("--")) throw new UsageError(`unknown option ${a}`);
    else paths.push(a.startsWith("/") ? a : `/${a}`);
  }
  if (!opts.help && paths.length === 0) throw new UsageError("no paths given");
  return { opts, paths };
}

/**
 * Parses one Set-Cookie header, keeping the attributes Chrome needs to store
 * the cookie as the server set it (next-auth marks its cookies HttpOnly).
 */
export function parseSetCookie(header) {
  const [pair, ...attrs] = header.split(";").map((part) => part.trim());
  const i = pair.indexOf("=");
  /** @type {{ name: string, value: string, path: string, httpOnly?: boolean, secure?: boolean, sameSite?: "Strict" | "Lax" | "None", expires?: number }} */
  const cookie = { name: pair.slice(0, i), value: pair.slice(i + 1), path: "/" };
  for (const attr of attrs) {
    const [key, ...rest] = attr.split("=");
    const value = rest.join("=");
    const k = key.toLowerCase();
    if (k === "httponly") cookie.httpOnly = true;
    else if (k === "secure") cookie.secure = true;
    else if (k === "path") cookie.path = value || "/";
    else if (k === "samesite") cookie.sameSite = { strict: "Strict", lax: "Lax", none: "None" }[value.toLowerCase()];
    else if (k === "max-age") cookie.expires = Date.now() / 1000 + Number(value);
    else if (k === "expires") cookie.expires = Date.parse(value) / 1000;
  }
  return cookie;
}

/** True for the app's sign-in pages. Looks at the path only, never the query string. */
export function isSignInPath(url) {
  const { pathname } = new URL(url, "http://localhost");
  return /^\/(admin\/)?login\/?$/.test(pathname) || /^\/api\/auth\/signin(\/|$)/.test(pathname);
}

/**
 * Compares where a check landed with what was requested. Any other path is a
 * redirect, reported but allowed; landing on sign-in from elsewhere is an error.
 */
export function classifyRedirect(requestedUrl, finalUrl) {
  if (!finalUrl) return { redirectedTo: null, toSignIn: false };
  const requested = new URL(requestedUrl);
  const landed = new URL(finalUrl);
  const sameOrigin = siteKey(landed) === siteKey(requested);
  if (sameOrigin && landed.pathname + landed.search === requested.pathname + requested.search) return { redirectedTo: null, toSignIn: false };
  // Shown with its origin when it left the site being checked; query values are never shown.
  const redirectedTo = (sameOrigin ? "" : landed.origin) + displayPath(landed.pathname + landed.search);
  return { redirectedTo, toSignIn: sameOrigin && isSignInPath(landed.href) && !isSignInPath(requested.href) };
}

// localhost, 127.0.0.1 and ::1 are the same local server (Next.js rewrites loopback
// hosts to localhost when it builds redirects).
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
function siteKey(url) {
  const host = LOOPBACK.has(url.hostname) ? "localhost" : url.hostname;
  return `${url.protocol}//${host}:${url.port || (url.protocol === "https:" ? "443" : "80")}`;
}

/**
 * Replaces query values inside free text, such as a console message that prints a
 * URL: "?token=abc&x=1" becomes "?token=…&x=…".
 */
export function redactText(text) {
  return String(text).replace(/([?&][^=\s&#?]+=)[^&#\s"'`<>)]*/g, "$1…");
}

/**
 * A path or URL for logs and reports, with every query value replaced: a URL can
 * carry tokens, email addresses or private search text (RULES.md: no personal
 * data in logs). Keys stay, so "/reset?token=…" still says what was checked.
 */
export function displayPath(pathOrUrl) {
  const absolute = /^[a-z][a-z0-9+.-]*:/i.test(pathOrUrl);
  const url = new URL(pathOrUrl, "http://localhost");
  const keys = [...new Set(url.searchParams.keys())];
  const query = keys.length ? `?${keys.map((k) => `${k}=…`).join("&")}` : "";
  return (absolute ? url.origin : "") + url.pathname + query;
}

/** A readable, collision-free file name for a page and width. */
export function screenshotName(path, width) {
  // The readable part uses the path only; query values could be private (see displayPath).
  const { pathname } = new URL(path, "http://localhost");
  const readable = (pathname.replace(/^\//, "").replace(/[^a-zA-Z0-9-]+/g, "_").replace(/^_+|_+$/g, "") || "home").slice(0, 60);
  const digest = createHash("sha1").update(path).digest("hex").slice(0, 8);
  return `${readable}-${digest}-${width}.jpg`;
}

/** Whether one result is a failure. */
export function failed(result) {
  return !result.status || result.status >= 400 || result.errors.length > 0 || result.overflow;
}

/** The process exit code for a run. */
export function exitCode(results) {
  return results.length === 0 || results.some(failed) ? 1 : 0;
}

/** Finds a Chrome or Chromium binary, or returns null. */
export function findChrome(env = process.env) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  // Browsers Playwright already downloaded (no install needed).
  const pw = join(homedir(), process.platform === "darwin" ? "Library/Caches/ms-playwright" : ".cache/ms-playwright");
  if (existsSync(pw)) {
    for (const dir of readdirSync(pw).filter((d) => d.startsWith("chromium")).sort().reverse()) {
      candidates.push(
        join(pw, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
        join(pw, dir, "chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
        join(pw, dir, "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
        join(pw, dir, "chrome-linux64/chrome"),
        join(pw, dir, "chrome-mac/Chromium.app/Contents/MacOS/Chromium"),
        join(pw, dir, "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium"),
        join(pw, dir, "chrome-linux/chrome"),
      );
    }
  }
  return candidates.find((c) => existsSync(c)) ?? null;
}
