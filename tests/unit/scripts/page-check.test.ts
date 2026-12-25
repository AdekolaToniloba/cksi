import { spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findChrome } from "../../../scripts/agent/page-check-lib.mjs";

// End-to-end: runs the real checker in headless Chrome against local fixture
// pages. Skipped where no Chrome is installed.
const CLI = resolve(__dirname, "../../../scripts/agent/page-check.mjs");
const VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1">';
const page = (body: string) => `<!doctype html><html><head>${VIEWPORT}</head><body style="margin:0">${body}</body></html>`;

const WIDE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="40"><rect width="800" height="40"/></svg>';
const FIXTURES: Record<string, { status?: number; location?: string; html?: string; delay?: number; type?: string }> = {
  "/ok": { html: page("<p>fine</p>") },
  "/wide": { html: page('<div style="width:600px;height:20px"></div>') },
  "/boom": { html: page("<script>throw new Error('boom')</script>") },
  "/broken-image": { html: page('<img src="/missing.png" alt="">') },
  "/client-redirect": { html: page("<script>setTimeout(() => history.replaceState(null, '', '/admin/login'), 50)</script>") },
  "/replace": { html: page("<script>setTimeout(() => location.replace('/ok'), 50)</script>") },
  "/admin": { status: 302, location: "/admin/login" },
  "/broken-frame": { html: page('<iframe src="/no-such-frame"></iframe>') },
  // Starts replacing itself inside a 1.5 s settle window; the new page arrives only
  // after that window has ended, then throws.
  // Replaces itself after the page has gone idle, with a slow destination: the report
  // must describe the destination (status, URL and its error), not the page replaced.
  "/late-replace": { html: page("<script>setTimeout(() => location.replace('/slow-boom'), 1500)</script>") },
  "/slow-boom": { delay: 2000, html: page("<script>throw new Error('late boom')</script>") },
  "/leak": { html: page("<script>console.error('failed at ' + location.href)</script>") },
  // Starts a slow request inside a 1.5 s settle window and fails when it returns.
  "/late-fetch": { html: page("<script>setTimeout(() => fetch('/slow-json').then(() => { throw new Error('fetch failed late'); }), 1000)</script>") },
  "/slow-json": { delay: 2000, html: "{}", type: "application/json" },
  // A lazy image far below the fold, wider than the screen and without reserved size.
  "/lazy-wide": { html: page('<div style="height:3000px"></div><img loading="lazy" src="/wide.svg" alt="">') },
  "/wide.svg": { html: WIDE_SVG, type: "image/svg+xml" },
  "/admin/login": { html: page("<form>sign in</form>") },
};

let server: Server;
let base = "";
const chrome = findChrome();

beforeAll(async () => {
  server = createServer((req, res) => {
    const fixture = FIXTURES[new URL(req.url ?? "/", "http://x").pathname];
    if (!fixture) {
      res.writeHead(404, { "content-type": "text/html" }).end(page("<p>not found</p>"));
      return;
    }
    if (fixture.location) {
      res.writeHead(fixture.status ?? 302, { location: fixture.location }).end();
      return;
    }
    setTimeout(() => res.writeHead(fixture.status ?? 200, { "content-type": fixture.type ?? "text/html" }).end(fixture.html), fixture.delay ?? 0);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((done) => server.close(done));
});

function runChecker(args: string[]): Promise<{ code: number | null; lines: string[] }> {
  return new Promise((done) => {
    const child = spawn(process.execPath, [CLI, "--base", base, "--widths", "375", "--settle", "200", "--timeout", "10000", ...args], {
      env: { ...process.env, ...(chrome ? { CHROME_PATH: chrome } : {}) },
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => done({ code, lines: out.split("\n") }));
  });
}

const lineFor = (lines: string[], path: string) => lines.find((l) => new RegExp(`^\\S+ ${path.replace(/[?]/g, "\\?")}( |$)`).test(l)) ?? "";

describe.skipIf(!chrome)("page-check in Chrome", () => {
  let lines: string[] = [];
  let code: number | null = null;

  beforeAll(async () => {
    ({ code, lines } = await runChecker([
      "/ok", "/wide", "/boom", "/broken-image", "/client-redirect", "/replace", "/admin?next=/admin/login", "/missing",
      "/broken-frame",
    ]));
  }, 90_000);

  it("passes a healthy page", () => {
    expect(lineFor(lines, "/ok")).toMatch(/^200 \/ok @375 errors=0$/);
  });

  it("flags horizontal overflow on mobile", () => {
    expect(lineFor(lines, "/wide")).toContain("OVERFLOW");
  });

  it("collects uncaught exceptions", () => {
    expect(lineFor(lines, "/boom")).toMatch(/errors=1/);
  });

  it("collects browser errors for failed subresources", () => {
    expect(lineFor(lines, "/broken-image")).toMatch(/errors=1/);
  });

  it("fails a client-side redirect to sign-in", () => {
    expect(lineFor(lines, "/client-redirect")).toMatch(/-> \/admin\/login .*errors=1/);
  });

  it("follows a location.replace redirect to its document", () => {
    expect(lineFor(lines, "/replace")).toMatch(/^200 \/replace -> \/ok @375 errors=0$/);
  });

  it("fails a server redirect to sign-in even when the query mentions sign-in", () => {
    expect(lineFor(lines, "/admin?next=…")).toMatch(/-> \/admin\/login .*errors=1/);
  });

  it("never prints query values", () => {
    expect(lines.join("\n")).not.toContain("next=/admin/login");
  });

  it("reports a failed iframe document", () => {
    expect(lineFor(lines, "/broken-frame")).toMatch(/^200 \/broken-frame @375 errors=[1-9]/);
  });

  it("redacts query values in error text", async () => {
    const run = await runChecker(["/leak?token=secret"]);
    const out = run.lines.join("\n");
    expect(out).toContain("token=…");
    expect(out).not.toContain("secret");
  }, 30_000);

  it("waits for requests started during the settle window", async () => {
    const run = await runChecker(["--settle", "1500", "/late-fetch"]);
    expect(lineFor(run.lines, "/late-fetch")).toMatch(/^200 \/late-fetch @375 errors=1$/);
  }, 30_000);

  it("measures overflow after --full has loaded lazy images", async () => {
    const shots = mkdtempSync(join(tmpdir(), "page-check-shots-"));
    try {
      const run = await runChecker(["--full", "--shots", shots, "/lazy-wide"]);
      expect(lineFor(run.lines, "/lazy-wide")).toContain("OVERFLOW");
    } finally {
      rmSync(shots, { recursive: true, force: true });
    }
  }, 30_000);

  it("waits for a document that replaces the page during the settle window", async () => {
    const run = await runChecker(["--settle", "1500", "/late-replace"]);
    expect(lineFor(run.lines, "/late-replace")).toMatch(/^200 \/late-replace -> \/slow-boom @375 errors=1$/);
  }, 30_000);

  it("reports the HTTP status of a missing page", () => {
    expect(lineFor(lines, "/missing")).toMatch(/^404 \/missing @375/);
  });

  it("exits 1 when any check failed", () => {
    expect(code).toBe(1);
  });

  it("exits 0 when every check passed", async () => {
    const run = await runChecker(["/ok"]);
    expect(run.code).toBe(0);
  }, 30_000);

  it("misses its deadline as a failure", async () => {
    const run = await runChecker(["--timeout", "1", "/ok"]);
    expect(run.code).toBe(1);
    expect(run.lines.join("\n")).toContain("timed out after 1 ms");
  }, 30_000);
});
