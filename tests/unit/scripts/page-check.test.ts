import { spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findChrome } from "../../../scripts/agent/page-check-lib.mjs";

// End-to-end: runs the real checker in headless Chrome against local fixture
// pages. Skipped where no Chrome is installed.
const CLI = resolve(__dirname, "../../../scripts/agent/page-check.mjs");
const VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1">';
const page = (body: string) => `<!doctype html><html><head>${VIEWPORT}</head><body style="margin:0">${body}</body></html>`;

const FIXTURES: Record<string, { status?: number; location?: string; html?: string }> = {
  "/ok": { html: page("<p>fine</p>") },
  "/wide": { html: page('<div style="width:600px;height:20px"></div>') },
  "/boom": { html: page("<script>throw new Error('boom')</script>") },
  "/broken-image": { html: page('<img src="/missing.png" alt="">') },
  "/client-redirect": { html: page("<script>setTimeout(() => history.replaceState(null, '', '/admin/login'), 50)</script>") },
  "/replace": { html: page("<script>setTimeout(() => location.replace('/ok'), 50)</script>") },
  "/admin": { status: 302, location: "/admin/login" },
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
    res.writeHead(fixture.status ?? 200, { "content-type": "text/html" }).end(fixture.html);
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
    expect(lineFor(lines, "/admin?next=/admin/login")).toMatch(/-> \/admin\/login .*errors=1/);
  });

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
