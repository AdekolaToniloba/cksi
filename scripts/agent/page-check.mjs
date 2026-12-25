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
// browser. The decisions live in page-check-lib.mjs, which has unit tests.

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { USAGE, UsageError, classifyRedirect, displayPath, exitCode, findChrome, parseArgs, parseSetCookie, redactText, screenshotName } from "./page-check-lib.mjs";

let opts;
let paths;
try {
  ({ opts, paths } = parseArgs(process.argv.slice(2)));
} catch (error) {
  if (!(error instanceof UsageError)) throw error;
  console.error(`${error.message}\n${USAGE}`);
  process.exit(2);
}
if (opts.help) { console.log(USAGE); process.exit(0); }
if (opts.shots) mkdirSync(opts.shots, { recursive: true });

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

// Sign in and find Chrome before starting it, so a failure leaves nothing running.
let cookies = null;
let chromePath = null;
try {
  cookies = opts.login ? await signIn() : null;
  chromePath = findChrome();
  if (!chromePath) throw new Error("No Chrome found. Set CHROME_PATH.");
} catch (error) {
  console.error(`page-check: ${error.message}`);
  process.exit(2);
}

// ---- Chrome, always shut down and its profile removed on the way out ----
const profile = mkdtempSync(join(tmpdir(), "page-check-"));
const chrome = spawn(chromePath, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run",
  "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0",
  // Tabs checked in parallel are background tabs; without these Chrome delays their timers.
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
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

let code = 1;
try {
  code = await run();
} catch (error) {
  console.error(`page-check: ${error.message}`);
} finally {
  await shutdown();
}
process.exit(code);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ---- minimal CDP client (flattened sessions over one browser socket) ----
async function run() {
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const t = setTimeout(() => reject(new Error("Chrome did not start")), 15000);
    chrome.stderr.on("data", (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } });
    chrome.once("exit", (exit) => reject(new Error(`Chrome exited (${exit})`)));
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

  async function check(path, width) {
    const result = { path, width, status: 0, finalUrl: null, redirectedTo: null, errors: [], counts: Object.fromEntries(opts.count.map((c) => [c, 0])), overflow: false, shot: null };
    let targetId = null;
    let sessionId = null;
    let timer;
    // Set when the deadline passes: the work stops at its next step and closes any tab it opened.
    let cancelled = false;
    const deadline = new Promise((_, reject) => { timer = setTimeout(() => { cancelled = true; reject(new Error(`timed out after ${opts.timeout} ms`)); }, opts.timeout); });
    const step = async (promise) => { const value = await promise; if (cancelled) throw new Error("cancelled"); return value; };
    // The main frame's current document. Its loaderId is also the requestId of the
    // document request. A location.replace() or meta refresh moves it to a new loader.
    let mainFrameId = null;
    let activeLoader = null;
    const documents = new Map(); // requestId -> { status, url, failed }
    const idleLoaders = new Set();
    const idleWaiters = new Map(); // loaderId -> resolve
    const markIdle = (loader) => { idleLoaders.add(loader); idleWaiters.get(loader)?.(); };
    const waitIdle = (loader) => (idleLoaders.has(loader) ? Promise.resolve() : new Promise((r) => idleWaiters.set(loader, r)));
    // A main-frame navigation that has started but not committed yet (location.replace, a meta refresh).
    let navigationPending = false;
    let navigationDone = null;
    const finishNavigation = () => { navigationPending = false; navigationDone?.(); navigationDone = null; };
    const waitNavigation = () => (navigationPending ? new Promise((r) => (navigationDone = r)) : Promise.resolve());
    const isMainFrame = (frameId) => !mainFrameId || frameId === mainFrameId;
    // Browser log entries are judged once the final main document is known (see below).
    const logEntries = [];
    // Requests in flight, so a fetch started during the settle wait is waited for too.
    // Long-lived streams never finish and are left out.
    const inFlight = new Set();
    let quietChanged = null;
    const noteFlight = () => { quietChanged?.(); quietChanged = null; };
    const waitQuiet = async () => {
      for (;;) {
        while (inFlight.size > 0) await new Promise((r) => (quietChanged = r));
        await sleep(500);
        if (inFlight.size === 0) return;
      }
    };
    const work = (async () => {
      ({ targetId } = await send("Target.createTarget", { url: "about:blank" }));
      if (cancelled) {
        // The tab arrived after the deadline: close it here, however late that is.
        await send("Target.closeTarget", { targetId }).catch(() => {});
        throw new Error("cancelled");
      }
      ({ sessionId } = await step(send("Target.attachToTarget", { targetId, flatten: true })));
      const s = (method, params) => step(send(method, params, sessionId));
      listeners.set(sessionId, (method, p) => {
        if (method === "Network.requestWillBeSent") {
          for (const c of opts.count) if (p.request.url.includes(c)) result.counts[c]++;
          if (p.type !== "EventSource" && p.type !== "WebSocket") { inFlight.add(p.requestId); noteFlight(); }
        } else if (method === "Network.loadingFinished") {
          inFlight.delete(p.requestId); noteFlight();
        } else if (method === "Network.responseReceived" && p.type === "Document") {
          documents.set(p.requestId, { ...documents.get(p.requestId), status: p.response.status, url: p.response.url });
        } else if (method === "Network.loadingFailed") {
          inFlight.delete(p.requestId); noteFlight();
          if (p.type === "Document") {
            documents.set(p.requestId, { ...documents.get(p.requestId), failed: p.errorText });
            markIdle(p.requestId);
          }
        } else if (method === "Page.frameStartedLoading" && isMainFrame(p.frameId)) {
          navigationPending = true;
        } else if (method === "Page.frameNavigated" && !p.frame.parentId && isMainFrame(p.frame.id)) {
          activeLoader = p.frame.loaderId;
          finishNavigation();
          // A replaced document never goes idle: release anyone waiting on it so the loop moves on.
          for (const [loader, release] of idleWaiters) if (loader !== activeLoader) { idleWaiters.delete(loader); release(); }
        } else if (method === "Page.frameStoppedLoading" && isMainFrame(p.frameId)) {
          finishNavigation(); // also ends a navigation that never committed (a 204, a download)
        } else if (method === "Runtime.exceptionThrown") {
          result.errors.push(redactText(p.exceptionDetails?.exception?.description?.split("\n")[0] || p.exceptionDetails?.text));
        } else if (method === "Runtime.consoleAPICalled" && p.type === "error") {
          result.errors.push(redactText(p.args.map((a) => a.value ?? a.description ?? "").join(" ")).slice(0, 200));
        } else if (method === "Log.entryAdded" && p.entry.level === "error") {
          logEntries.push(p.entry);
        } else if (method === "Page.lifecycleEvent" && p.name === "networkIdle" && isMainFrame(p.frameId)) {
          markIdle(p.loaderId);
        }
      });
      await Promise.all([s("Network.enable"), s("Page.enable"), s("Runtime.enable"), s("Log.enable"), s("Page.setLifecycleEventsEnabled", { enabled: true })]);
      // Tabs share the profile's HTTP cache. A tab closed while one of its requests
      // was still running (a Next.js <Link> prefetch started after the page went
      // idle) can leave that URL's cache entry locked, and the next check that
      // requests it never goes idle. Every check is a cold, first-visit load.
      await s("Network.setCacheDisabled", { cacheDisabled: true });
      await s("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      // Every tab behaves as the focused one (timers, focus events, requestAnimationFrame).
      await s("Emulation.setFocusEmulationEnabled", { enabled: true });
      // Reduced motion shows final states at once, so no scroll-to-reveal loop is needed.
      await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      if (cookies) for (const c of cookies) await s("Network.setCookie", { ...c, url: opts.base });
      const nav = await s("Page.navigate", { url: opts.base + path });
      if (nav.errorText) throw new Error(`navigation failed: ${nav.errorText}`);
      mainFrameId = nav.frameId;
      // frameNavigated may already have moved activeLoader on to a redirect's document.
      if (!activeLoader) activeLoader = nav.loaderId;
      // Wait for the current document to go idle and settle. If a redirect started or
      // replaced it meanwhile, wait for that navigation, then for the new document.
      let settled;
      do {
        settled = activeLoader;
        await step(waitIdle(settled));
        await step(sleep(opts.settle));
        await step(waitNavigation());
        // Requests started during the settle wait (hydration fetches) must finish first.
        await step(waitQuiet());
      } while (activeLoader !== settled);
      const measure = async () => (await s("Runtime.evaluate", {
        expression: "document.fonts.ready.then(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, href: location.href }))",
        awaitPromise: true, returnByValue: true,
      })).result.value || { w: 0, h: 900 };
      let m = await measure();
      if (opts.full) {
        // captureBeyondViewport does not fetch lazy images. Load them all, then measure
        // again: images without reserved space change the page's size.
        await s("Runtime.evaluate", {
          expression: `Promise.all([...document.images].map((img) => { img.loading = "eager"; return img.decode().catch(() => {}); }))`,
          awaitPromise: true,
        });
        m = await measure();
      }
      // Client-side redirects (router.push) change the URL without a new document response.
      if (m.href) result.finalUrl = m.href;
      // Compare with the requested width: mobile emulation can widen innerWidth to fit overflowing content.
      result.overflow = m.w > width + 1;
      if (opts.shots) {
        const height = opts.full ? Math.min(m.h, 8000) : 900;
        const shot = await s("Page.captureScreenshot", { format: "jpeg", quality: 70, captureBeyondViewport: opts.full, clip: { x: 0, y: 0, width, height, scale: 1 } });
        result.shot = join(opts.shots, screenshotName(path, width));
        writeFileSync(result.shot, Buffer.from(shot.data, "base64"));
      }
    })();
    try {
      await Promise.race([work, deadline]);
    } catch (error) {
      result.errors.push(`check failed: ${redactText(error.message)}`);
      // Let a cancelled check reach its next step and stop, so it never runs alongside the next job.
      await within(work, 2000).catch(() => {});
    } finally {
      clearTimeout(timer);
      if (sessionId) listeners.delete(sessionId);
      if (targetId) await within(send("Target.closeTarget", { targetId }), 2000).catch(() => {});
    }
    // Only the final main document's own HTTP-status diagnostic is skipped (its status is
    // reported), plus Chrome's implicit /favicon.ico request. Failed iframes and every
    // other request still count.
    for (const entry of logEntries) {
      if (entry.source === "network" && entry.networkRequestId && entry.networkRequestId === activeLoader) continue;
      if (entry.source === "network" && entry.url && new URL(entry.url, opts.base).pathname === "/favicon.ico") continue;
      result.errors.push(`${entry.source}: ${redactText(entry.text)}${entry.url ? ` (${displayPath(entry.url)})` : ""}`.slice(0, 200));
    }
    const doc = activeLoader ? documents.get(activeLoader) : null;
    if (doc) {
      result.status = doc.status ?? 0;
      result.finalUrl ??= doc.url ?? null;
      if (doc.failed) result.errors.unshift(`page did not load: ${doc.failed}`);
    }
    const redirect = classifyRedirect(opts.base + path, result.finalUrl);
    result.redirectedTo = redirect.redirectedTo;
    if (redirect.toSignIn) result.errors.push(`redirected to sign-in (${redirect.redirectedTo}); use --login`);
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
      console.log(`${r.status || "ERR"} ${displayPath(r.path)}${moved} @${r.width} errors=${r.errors.length}${r.overflow ? " OVERFLOW" : ""}${counts}${r.shot ? ` shot=${r.shot}` : ""}`);
      for (const e of r.errors.slice(0, 3)) console.log(`    ${e}`);
    }
  }));
  return exitCode(results);
}
