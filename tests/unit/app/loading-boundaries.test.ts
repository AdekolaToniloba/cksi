import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// A loading.tsx wraps everything below it in a Suspense boundary, so Next.js
// starts streaming the response, with status 200, before the page has finished
// rendering. A notFound() under it then shows the not-found page with 200
// instead of 404.
const APP = resolve(__dirname, "../../../app");
const LOADING_FILES = ["loading.tsx", "loading.ts", "loading.jsx", "loading.js"];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(tsx?|jsx?)$/.test(entry.name) ? [path] : [];
  });
}

function loadingBoundariesAbove(file: string): string[] {
  const found: string[] = [];
  for (let dir = dirname(file); dir.startsWith(APP); dir = dirname(dir)) {
    for (const name of LOADING_FILES) {
      if (existsSync(join(dir, name))) found.push(relative(APP, join(dir, name)));
    }
    if (dir === APP) break;
  }
  return found;
}

const callsNotFound = sourceFiles(APP).filter((file) =>
  /\bnotFound\s*\(/.test(readFileSync(file, "utf8")),
);

describe("loading boundaries", () => {
  it("finds the routes that call notFound()", () => {
    const routes = callsNotFound.map((file) => relative(APP, file));
    expect(routes).toEqual(
      expect.arrayContaining([join("blog", "[slug]", "page.tsx"), join("gallery", "[slug]", "page.tsx")]),
    );
  });

  it.each(callsNotFound.map((file) => [relative(APP, file), file]))(
    "%s has no loading.tsx above it, so notFound() returns 404",
    (_route, file) => {
      expect(loadingBoundariesAbove(file)).toEqual([]);
    },
  );
});
