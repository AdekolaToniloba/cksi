#!/usr/bin/env node
// scripts/agent/page-check.mjs
//
// Cheap page checks for agents and humans: one headless Chrome, a few tabs in
// parallel, a text report first and screenshots only when asked for.
//
// Past agent sessions spent most of their tool time on throwaway screenshot
// scripts: one Chrome launch per page and width, fixed sleeps, full-page PNGs
// at 2x, and every page re-rendered after a one-line change. This script
// replaces them. No dependencies: it speaks the Chrome DevTools Protocol over
// Node's built-in WebSocket (Node 22+).
//
// Usage:
//   node scripts/agent/page-check.mjs [options] <path> [<path> ...]
//
// Options:
//   --base <url>         Site to check (default http://localhost:3000)
//   --widths <list>      Comma-separated viewport widths (default 1440,375)
//   --shots <dir>        Save a JPEG per page and width into <dir>
//   --full               Capture the whole page (capped at 8000 px), not just the viewport
//   --count <substring>  Count requests whose URL contains <substring> (repeatable)
//   --concurrency <n>    Tabs at once (default 3)
//   --timeout <ms>       Per-page budget (default 15000)
//   --settle <ms>        Extra wait after the network goes idle, for requests
//                        fired after hydration (default 750)
//   --login              Sign in with the credentials provider first, using
//                        PAGE_CHECK_EMAIL / PAGE_CHECK_PASSWORD (local accounts only)
//
// Exit code 1 when any page returns >= 400, redirects to sign-in, throws, logs
// a console or browser error, overflows horizontally or misses its deadline.
// Other redirects are reported but allowed. Set CHROME_PATH to use a specific
// browser.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const opts = { base: "http://localhost:3000", widths: [1440, 375], shots: null, full: false, count: [], concurrency: 3, timeout: 15000, settle: 750, login: false };
const paths = [];
const usageError = (message) => { console.error(`${message}\n${readUsage()}`); process.exit(2); };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const next = () => { const v = args[++i]; if (v === undefined) usageError(`${a} needs a value`); return v; };
  if (a === "--base") opts.base = next().replace(/\/$/, "");
  else if (a === "--widths") {
    const raw = next().split(",");
    if (!raw.every((w) => /^[1-9]\d*$/.test(w.trim()))) usageError(`--widths takes positive whole numbers, e.g. 1440,375 (got "${raw.join(",")}")`);
    opts.widths = raw.map(Number);
  }
  else if (a === "--shots") opts.shots = next();
  else if (a === "--full") opts.full = true;
  else if (a === "--count") opts.count.push(next());
  else if (a === "--concurrency") opts.concurrency = Math.max(1, Number(next()) || 1);
  else if (a === "--timeout") opts.timeout = Number(next()) || opts.timeout;
  else if (a === "--settle") opts.settle = Math.max(0, Number(next()) || 0);
  else if (a === "--login") opts.login = true;
  else if (a === "-h" || a === "--help") { console.log(readUsage()); process.exit(0); }
  else if (a.startsWith("--")) usageError(`unknown option ${a}`);
  else paths.push(a.startsWith("/") ? a : `/${a}`);
}
if (paths.length === 0) usageError("no paths given");
if (opts.shots) mkdirSync(opts.shots, { recursive: true });

function readUsage() {
  return "usage: node scripts/agent/page-check.mjs [--base url] [--widths 1440,375] [--shots dir] [--full] [--count substr] [--concurrency n] [--timeout ms] [--settle ms] [--login] <path>...";
}

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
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
  const found = candidates.find((c) => existsSync(c));
  if (!found) throw new Error("No Chrome found. Set CHROME_PATH.");
  return found;
}

// Keeps each cookie's attributes so Chrome stores it exactly as the server set
// it (next-auth marks its session and CSRF cookies HttpOnly).
function parseSetCookie(header) {
  const [pair, ...attrs] = header.split(";").map((part) => part.trim());
  const i = pair.indexOf("=");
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

async function signIn() {
  const email = process.env.PAGE_CHECK_EMAIL;
  const password = process.env.PAGE_CHECK_PASSWORD;
  if (!email || !password) throw new Error("--login needs PAGE_CHECK_EMAIL and PAGE_CHECK_PASSWORD");
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(opts.base)) throw new Error("--login is for local servers only");
  const jar = new Map();
  const keep = (res) => { for (const header of res.headers.getSetCookie()) { const c = parseSetCookie(header); jar.set(c.name, c); } };
  const cookie = () => [...jar.values()].map((c) => `${c.name}=${c.value}`).join("; ");
  let res = await fetch(`${opts.base}/api/auth/csrf`); keep(res);
  const { csrfToken } = await res.json();
  res = await fetch(`${opts.base}/api/auth/callback/credentials`, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: cookie() },
    body: new URLSearchParams({ csrfToken, email, password, json: "true" }),
  });
  keep(res);
  if (![...jar.keys()].some((k) => k.includes("session-token"))) throw new Error(`sign-in failed (HTTP ${res.status})`);
  return [...jar.values()];
}

// Sign in before Chrome starts, so a failed sign-in leaves nothing running.
let cookies = null;
try {
  cookies = opts.login ? await signIn() : null;
} catch (error) {
  console.error(`page-check: ${error.message}`);
  process.exit(2);
}

// ---- Chrome, always shut down and its profile removed on the way out ----
const profile = mkdtempSync(join(tmpdir(), "page-check-"));
const chrome = spawn(findChrome(), [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run",
  "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0",
  `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
const chromeExited = new Promise((resolve) => chrome.once("exit", resolve));
let ws = null;
async function shutdown() {
  if (ws) {
    // Closing on purpose: stop the socket handlers from failing commands nobody waits for any more.
    ws.onclose = null;
    ws.onerror = null;
    ws.onmessage = null;
    try { ws.close(); } catch { /* already closed */ }
  }
  if (chrome.exitCode === null && chrome.signalCode === null) {
    chrome.kill();
    const forced = setTimeout(() => chrome.kill("SIGKILL"), 3000);
    await chromeExited;
    clearTimeout(forced);
  }
  // Chrome's helper processes can still be writing as it exits; retry briefly.
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* leave it to the OS temp cleaner */ }
}
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => { void shutdown().finally(() => process.exit(130)); });
// Any unexpected crash still stops Chrome and removes its profile.
for (const event of ["uncaughtException", "unhandledRejection"]) {
  process.once(event, (error) => {
    console.error(`page-check: ${error?.message ?? error}`);
    void shutdown().finally(() => process.exit(1));
  });
}

let exitCode = 1;
try {
  exitCode = await run();
} catch (error) {
  console.error(`page-check: ${error.message}`);
} finally {
  await shutdown();
}
process.exit(exitCode);

// ---- minimal CDP client (flattened sessions over one browser socket) ----
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const t = setTimeout(() => reject(new Error("Chrome did not start")), 15000);
    chrome.stderr.on("data", (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } });
    chrome.once("exit", (code) => reject(new Error(`Chrome exited (${code})`)));
  });
  ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0;
  const pending = new Map();
  const listeners = new Map(); // sessionId -> fn(method, params)
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const { resolve, reject } = pending.get(d.id); pending.delete(d.id); if (d.error) reject(new Error(d.error.message)); else resolve(d.result); }
    else if (d.method && d.sessionId && listeners.has(d.sessionId)) listeners.get(d.sessionId)(d.method, d.params);
  };
  // A closed or broken socket fails every command still waiting, so nothing hangs on a dead browser.
  const failPending = (why) => { for (const { reject } of pending.values()) reject(new Error(why)); pending.clear(); };
  ws.onclose = () => failPending("browser connection closed");
  ws.onerror = () => failPending("browser connection failed");
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (ws.readyState !== WebSocket.OPEN) { reject(new Error("browser connection closed")); return; }
    const id = ++seq; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const within = (promise, ms) => Promise.race([promise, sleep(ms).then(() => { throw new Error(`no reply in ${ms} ms`); })]);

  const isSignIn = (url) => /\/(admin\/)?login(\/|$|\?)|\/api\/auth\/signin/.test(new URL(url).pathname + new URL(url).search);

  async function check(path, width) {
    const result = { path, width, status: 0, finalUrl: null, errors: [], counts: Object.fromEntries(opts.count.map((c) => [c, 0])), overflow: false, shot: null };
    let targetId = null;
    let sessionId = null;
    let timer;
    const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`timed out after ${opts.timeout} ms`)), opts.timeout); });
    // The navigation's loaderId is also the requestId of its document request.
    let loaderId = null;
    let frameId = null;
    const idleLoaders = new Set();
    // Document responses and failures by requestId: they can arrive before Page.navigate returns the loaderId.
    const documents = new Map();
    let idle;
    const idleP = new Promise((r) => (idle = r));
    // Skips only two network diagnostics: the document's own HTTP status (reported as the
    // status) and Chrome's implicit /favicon.ico request. Other errors on the document URL,
    // such as blocked scripts, still count.
    const ignoredLogEntry = (entry) => {
      if (entry.source !== "network" || !entry.url) return false;
      return entry.url === documents.get(loaderId)?.url || new URL(entry.url, opts.base).pathname === "/favicon.ico";
    };
    const settleIfIdle = () => { if (loaderId && idleLoaders.has(`${frameId}:${loaderId}`)) idle(); };
    const work = (async () => {
      ({ targetId } = await send("Target.createTarget", { url: "about:blank" }));
      ({ sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }));
      const s = (method, params) => send(method, params, sessionId);
      listeners.set(sessionId, (method, p) => {
        if (method === "Network.requestWillBeSent") {
          for (const c of opts.count) if (p.request.url.includes(c)) result.counts[c]++;
        } else if (method === "Network.responseReceived" && p.type === "Document") {
          documents.set(p.requestId, { ...documents.get(p.requestId), status: p.response.status, url: p.response.url });
        } else if (method === "Network.loadingFailed" && p.type === "Document") {
          documents.set(p.requestId, { ...documents.get(p.requestId), failed: p.errorText });
          if (p.requestId === loaderId) idle();
        } else if (method === "Runtime.exceptionThrown") {
          result.errors.push(p.exceptionDetails?.exception?.description?.split("\n")[0] || p.exceptionDetails?.text);
        } else if (method === "Runtime.consoleAPICalled" && p.type === "error") {
          result.errors.push(p.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
        } else if (method === "Log.entryAdded" && p.entry.level === "error" && !ignoredLogEntry(p.entry)) {
          // Browser-generated errors: failed subresources, CSP violations and the like.
          result.errors.push(`${p.entry.source}: ${p.entry.text}${p.entry.url ? ` (${p.entry.url})` : ""}`.slice(0, 200));
        } else if (method === "Page.lifecycleEvent" && p.name === "networkIdle") {
          idleLoaders.add(`${p.frameId}:${p.loaderId}`);
          settleIfIdle();
        }
      });
      await Promise.all([s("Network.enable"), s("Page.enable"), s("Runtime.enable"), s("Log.enable"), s("Page.setLifecycleEventsEnabled", { enabled: true })]);
      await s("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      // Reduced motion shows final states at once, so no scroll-to-reveal loop is needed.
      await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      if (cookies) for (const c of cookies) await s("Network.setCookie", { ...c, url: opts.base });
      const nav = await s("Page.navigate", { url: opts.base + path });
      if (nav.errorText) throw new Error(`navigation failed: ${nav.errorText}`);
      ({ loaderId, frameId } = nav);
      if (documents.get(loaderId)?.failed) idle();
      settleIfIdle();
      await idleP;
      await sleep(opts.settle);
      const ev = await s("Runtime.evaluate", {
        expression: "document.fonts.ready.then(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, href: location.href }))",
        awaitPromise: true, returnByValue: true,
      });
      const m = ev.result.value || { w: 0, h: 900 };
      // Client-side redirects (router.push) change the URL without a new document response.
      if (m.href) result.settledUrl = m.href;
      // Compare with the requested width: mobile emulation can widen innerWidth to fit overflowing content.
      result.overflow = m.w > width + 1;
      if (opts.shots) {
        const height = opts.full ? Math.min(m.h, 8000) : 900;
        if (opts.full) {
          // captureBeyondViewport does not fetch lazy images; load those in range first.
          await s("Runtime.evaluate", {
            expression: `Promise.all([...document.images].filter((img) => img.getBoundingClientRect().top < ${height}).map((img) => { img.loading = "eager"; return img.decode().catch(() => {}); }))`,
            awaitPromise: true,
          });
        }
        const shot = await s("Page.captureScreenshot", { format: "jpeg", quality: 70, captureBeyondViewport: opts.full, clip: { x: 0, y: 0, width, height, scale: 1 } });
        result.shot = join(opts.shots, `${path.replace(/^\//, "").replace(/[/?=&]/g, "_") || "home"}-${width}.jpg`);
        writeFileSync(result.shot, Buffer.from(shot.data, "base64"));
      }
    })();
    try {
      await Promise.race([work, deadline]);
    } catch (error) {
      result.errors.push(`check failed: ${error.message}`);
    } finally {
      clearTimeout(timer);
      work.catch(() => {});
      if (sessionId) listeners.delete(sessionId);
      if (targetId) await within(send("Target.closeTarget", { targetId }), 2000).catch(() => {});
    }
    const doc = loaderId ? documents.get(loaderId) : null;
    if (doc) {
      result.status = doc.status ?? 0;
      result.finalUrl = doc.url ?? null;
      if (doc.failed) result.errors.unshift(`page did not load: ${doc.failed}`);
    }
    result.finalUrl = result.settledUrl ?? result.finalUrl;
    if (result.finalUrl && result.finalUrl !== opts.base + path) {
      const requested = new URL(opts.base + path);
      const landed = new URL(result.finalUrl);
      if (landed.pathname + landed.search !== requested.pathname + requested.search) {
        result.redirectedTo = landed.pathname + landed.search;
        if (isSignIn(result.finalUrl) && !isSignIn(requested.href)) result.errors.push(`redirected to sign-in (${result.redirectedTo}); use --login`);
      }
    }
    return result;
  }

  const jobs = paths.flatMap((p) => opts.widths.map((w) => [p, w]));
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(opts.concurrency, jobs.length) }, async () => {
    while (next < jobs.length) {
      const [p, w] = jobs[next++];
      const r = await check(p, w);
      results.push(r);
      const counts = Object.entries(r.counts).map(([k, v]) => ` count[${k}]=${v}`).join("");
      const moved = r.redirectedTo ? ` -> ${r.redirectedTo}` : "";
      console.log(`${r.status || "ERR"} ${r.path}${moved} @${r.width} errors=${r.errors.length}${r.overflow ? " OVERFLOW" : ""}${counts}${r.shot ? ` shot=${r.shot}` : ""}`);
      for (const e of r.errors.slice(0, 3)) console.log(`    ${e}`);
    }
  }));
  return results.some((r) => !r.status || r.status >= 400 || r.errors.length || r.overflow) ? 1 : 0;
}
