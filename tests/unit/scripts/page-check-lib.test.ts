import { describe, expect, it } from "vitest";
import {
  UsageError,
  classifyRedirect,
  displayPath,
  redactText,
  exitCode,
  isSignInPath,
  parseArgs,
  parseSetCookie,
  screenshotName,
} from "../../../scripts/agent/page-check-lib.mjs";

const ok = { status: 200, errors: [] as string[], overflow: false };

describe("page-check parseArgs", () => {
  it("applies defaults and normalises paths", () => {
    const { opts, paths } = parseArgs(["about", "/contact"]);
    expect(opts.base).toBe("http://localhost:3000");
    expect(opts.widths).toEqual([1440, 375]);
    expect(paths).toEqual(["/about", "/contact"]);
  });

  it("reads options", () => {
    const { opts } = parseArgs(["--base", "http://localhost:3311/", "--widths", "375,768", "--timeout", "5000", "--full", "/"]);
    expect(opts).toMatchObject({ base: "http://localhost:3311", widths: [375, 768], timeout: 5000, full: true });
  });

  it.each([
    [["--widths", "375px", "/"]],
    [["--widths", "", "/"]],
    [["--widths", "375,,768", "/"]],
    [["--widths", "0", "/"]],
    [["--bogus", "/"]],
    [["--base"]],
    [["--shots", "--login", "/admin"]],
    [["--timeout", "5s", "/"]],
    [["--timeout", "0", "/"]],
    [["--concurrency", "-1", "/"]],
    [["--settle", "abc", "/"]],
    [[]],
  ])("rejects %j", (args) => {
    expect(() => parseArgs(args)).toThrow(UsageError);
  });

  it("accepts a settle time of zero", () => {
    expect(parseArgs(["--settle", "0", "/"]).opts.settle).toBe(0);
  });

  it("allows --help without paths", () => {
    expect(parseArgs(["--help"]).opts.help).toBe(true);
  });
});

describe("page-check parseSetCookie", () => {
  it("keeps HttpOnly, Secure, SameSite and Path", () => {
    expect(parseSetCookie("next-auth.session-token=abc=def; Path=/; HttpOnly; Secure; SameSite=Lax")).toMatchObject({
      name: "next-auth.session-token",
      value: "abc=def",
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    });
  });

  it("leaves flags off when the server did not set them", () => {
    const cookie = parseSetCookie("theme=dark");
    expect(cookie.httpOnly).toBeUndefined();
    expect(cookie.path).toBe("/");
  });
});

describe("page-check redirects", () => {
  it("recognises sign-in pages by path only", () => {
    expect(isSignInPath("http://localhost/admin/login")).toBe(true);
    expect(isSignInPath("http://localhost/admin/login?callbackUrl=%2Fadmin")).toBe(true);
    expect(isSignInPath("http://localhost/api/auth/signin")).toBe(true);
    expect(isSignInPath("http://localhost/admin?next=/admin/login")).toBe(false);
    expect(isSignInPath("http://localhost/blog/login-tips")).toBe(false);
  });

  it("flags a redirect to sign-in even when the requested query mentions it", () => {
    expect(classifyRedirect("http://localhost/admin?next=/admin/login", "http://localhost/admin/login")).toEqual({
      redirectedTo: "/admin/login",
      toSignIn: true,
    });
  });

  it("treats loopback hosts as one site when spotting sign-in", () => {
    expect(classifyRedirect("http://127.0.0.1:3000/admin", "http://localhost:3000/admin/login")).toEqual({
      redirectedTo: "/admin/login",
      toSignIn: true,
    });
  });

  it("reports a redirect that only changes the origin, with the origin", () => {
    expect(classifyRedirect("http://localhost:3000/about", "https://example.org/about")).toEqual({
      redirectedTo: "https://example.org/about",
      toSignIn: false,
    });
  });

  it("never shows query values in a redirect", () => {
    expect(classifyRedirect("http://localhost/a", "http://localhost/reset?token=secret&email=a%40b.c").redirectedTo).toBe("/reset?token=…&email=…");
  });

  it("reports other redirects without failing them", () => {
    expect(classifyRedirect("http://localhost/old", "http://localhost/new")).toEqual({ redirectedTo: "/new", toSignIn: false });
  });

  it("does not report landing where requested", () => {
    expect(classifyRedirect("http://localhost/about", "http://localhost/about")).toEqual({ redirectedTo: null, toSignIn: false });
    expect(classifyRedirect("http://localhost/about", null)).toEqual({ redirectedTo: null, toSignIn: false });
  });

  it("does not fail a check of the sign-in page itself", () => {
    expect(classifyRedirect("http://localhost/admin/login", "http://localhost/admin/login?x=1").toSignIn).toBe(false);
  });
});

describe("page-check displayPath", () => {
  it("keeps query keys and drops their values", () => {
    expect(displayPath("/search?q=private+text&page=2")).toBe("/search?q=…&page=…");
    expect(displayPath("http://localhost:3000/reset?token=abc")).toBe("http://localhost:3000/reset?token=…");
    expect(displayPath("/about")).toBe("/about");
  });
});

describe("page-check redactText", () => {
  it("drops query values inside free text", () => {
    expect(redactText("failed at http://localhost:3000/reset?token=secret&email=a%40b.c now")).toBe(
      "failed at http://localhost:3000/reset?token=…&email=… now",
    );
    expect(redactText('GET "/search?q=private" 500')).toBe('GET "/search?q=…" 500');
    expect(redactText("no query here")).toBe("no query here");
  });
});

describe("page-check screenshotName", () => {
  it("gives different files to paths that look alike", () => {
    const a = screenshotName("/donate?currency=USD&amount=100", 375);
    const b = screenshotName("/donate?currency=USD_amount=100", 375);
    expect(a).not.toBe(b);
    expect(a).toMatch(/^donate-[0-9a-f]{8}-375\.jpg$/);
  });

  it("keeps query values out of the file name", () => {
    expect(screenshotName("/reset?token=secret", 375)).not.toContain("secret");
  });

  it("names the home page", () => {
    expect(screenshotName("/", 1440)).toMatch(/^home-[0-9a-f]{8}-1440\.jpg$/);
  });
});

describe("page-check exitCode", () => {
  it("passes only when every check passed", () => {
    expect(exitCode([ok, ok])).toBe(0);
    expect(exitCode([ok, { ...ok, status: 404 }])).toBe(1);
    expect(exitCode([ok, { ...ok, status: 0 }])).toBe(1);
    expect(exitCode([ok, { ...ok, errors: ["boom"] }])).toBe(1);
    expect(exitCode([ok, { ...ok, overflow: true }])).toBe(1);
    expect(exitCode([])).toBe(1);
  });
});
