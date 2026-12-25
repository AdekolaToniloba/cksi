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
// Exit code 1 when any page returns >= 400, throws, logs a console error or
// overflows horizontally. Set CHROME_PATH to use a specific browser.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const opts = { base: "http://localhost:3000", widths: [1440, 375], shots: null, full: false, count: [], concurrency: 3, timeout: 15000, settle: 750, login: false };
const paths = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const next = () => args[++i];
  if (a === "--base") opts.base = next().replace(/\/$/, "");
  else if (a === "--widths") opts.widths = next().split(",").map(Number).filter(Boolean);
  else if (a === "--shots") opts.shots = next();
  else if (a === "--full") opts.full = true;
  else if (a === "--count") opts.count.push(next());
  else if (a === "--concurrency") opts.concurrency = Math.max(1, Number(next()) || 1);
  else if (a === "--timeout") opts.timeout = Number(next()) || opts.timeout;
  else if (a === "--settle") opts.settle = Math.max(0, Number(next()) || 0);
  else if (a === "--login") opts.login = true;
  else if (a === "-h" || a === "--help") { console.log(readUsage()); process.exit(0); }
  else paths.push(a.startsWith("/") ? a : `/${a}`);
}
if (paths.length === 0) { console.error(readUsage()); process.exit(2); }
if (opts.shots) mkdirSync(opts.shots, { recursive: true });

function readUsage() {
  return "usage: node scripts/agent/page-check.mjs [--base url] [--widths 1440,375] [--shots dir] [--full] [--count substr] [--concurrency n] [--settle ms] [--login] <path>...";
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

async function signIn() {
  const email = process.env.PAGE_CHECK_EMAIL;
  const password = process.env.PAGE_CHECK_PASSWORD;
  if (!email || !password) throw new Error("--login needs PAGE_CHECK_EMAIL and PAGE_CHECK_PASSWORD");
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(opts.base)) throw new Error("--login is for local servers only");
  const jar = new Map();
  const keep = (res) => { for (const c of res.headers.getSetCookie()) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i), kv.slice(i + 1)); } };
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  let res = await fetch(`${opts.base}/api/auth/csrf`); keep(res);
  const { csrfToken } = await res.json();
  res = await fetch(`${opts.base}/api/auth/callback/credentials`, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: cookie() },
    body: new URLSearchParams({ csrfToken, email, password, json: "true" }),
  });
  keep(res);
  if (![...jar.keys()].some((k) => k.includes("session-token"))) throw new Error(`sign-in failed (HTTP ${res.status})`);
  return jar;
}

// ---- minimal CDP client (flattened sessions over one browser socket) ----
const chrome = spawn(findChrome(), [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run",
  "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0",
  `--user-data-dir=${join(process.env.TMPDIR || "/tmp", `page-check-${process.pid}`)}`, "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
const wsUrl = await new Promise((resolve, reject) => {
  let buf = "";
  const t = setTimeout(() => reject(new Error("Chrome did not start")), 15000);
  chrome.stderr.on("data", (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } });
  chrome.on("exit", (code) => reject(new Error(`Chrome exited (${code})`)));
});
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0;
const pending = new Map();
const listeners = new Map(); // sessionId -> fn(method, params)
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { const { resolve, reject } = pending.get(d.id); pending.delete(d.id); if (d.error) reject(new Error(d.error.message)); else resolve(d.result); }
  else if (d.method && d.sessionId && listeners.has(d.sessionId)) listeners.get(d.sessionId)(d.method, d.params);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
});

const cookies = opts.login ? await signIn() : null;

async function check(path, width) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (method, params) => send(method, params, sessionId);
  const result = { path, width, status: 0, errors: [], counts: Object.fromEntries(opts.count.map((c) => [c, 0])), overflow: false, shot: null };
  let mainRequest = null;
  let idle;
  const idleP = new Promise((r) => (idle = r));
  listeners.set(sessionId, (method, p) => {
    if (method === "Network.requestWillBeSent") {
      if (!mainRequest && p.type === "Document") mainRequest = p.requestId;
      for (const c of opts.count) if (p.request.url.includes(c)) result.counts[c]++;
    } else if (method === "Network.responseReceived" && p.requestId === mainRequest) result.status = p.response.status;
    else if (method === "Network.loadingFailed" && p.requestId === mainRequest) { result.errors.push(`page did not load: ${p.errorText}`); idle(); }
    else if (method === "Runtime.exceptionThrown") result.errors.push(p.exceptionDetails?.exception?.description?.split("\n")[0] || p.exceptionDetails?.text);
    else if (method === "Runtime.consoleAPICalled" && p.type === "error") result.errors.push(p.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
    else if (method === "Page.lifecycleEvent" && p.name === "networkIdle") idle();
  });
  try {
    await Promise.all([s("Network.enable"), s("Page.enable"), s("Runtime.enable"), s("Page.setLifecycleEventsEnabled", { enabled: true })]);
    await s("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
    // Reduced motion shows final states at once, so no scroll-to-reveal loop is needed.
    await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    if (cookies) for (const [name, value] of cookies) await s("Network.setCookie", { name, value, url: opts.base });
    await s("Page.navigate", { url: opts.base + path });
    await Promise.race([idleP, new Promise((r) => setTimeout(r, opts.timeout))]);
    await new Promise((r) => setTimeout(r, opts.settle));
    const ev = await s("Runtime.evaluate", {
      expression: "document.fonts.ready.then(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, iw: innerWidth }))",
      awaitPromise: true, returnByValue: true,
    });
    const m = ev.result.value || { w: 0, h: 900, iw: width };
    result.overflow = m.w > m.iw + 1;
    if (opts.shots) {
      const height = opts.full ? Math.min(m.h, 8000) : 900;
      const shot = await s("Page.captureScreenshot", { format: "jpeg", quality: 70, captureBeyondViewport: opts.full, clip: { x: 0, y: 0, width, height, scale: 1 } });
      result.shot = join(opts.shots, `${path.replace(/^\//, "").replace(/[/?=&]/g, "_") || "home"}-${width}.jpg`);
      writeFileSync(result.shot, Buffer.from(shot.data, "base64"));
    }
  } catch (error) {
    result.errors.push(`check failed: ${error.message}`);
  } finally {
    listeners.delete(sessionId);
    await send("Target.closeTarget", { targetId }).catch(() => {});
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
    console.log(`${r.status || "ERR"} ${r.path} @${r.width} errors=${r.errors.length}${r.overflow ? " OVERFLOW" : ""}${counts}${r.shot ? ` shot=${r.shot}` : ""}`);
    for (const e of r.errors.slice(0, 3)) console.log(`    ${e}`);
  }
}));
ws.close();
chrome.kill();
process.exit(results.some((r) => !r.status || r.status >= 400 || r.errors.length || r.overflow) ? 1 : 0);
