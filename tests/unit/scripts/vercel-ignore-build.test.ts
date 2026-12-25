import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Runs scripts/vercel-ignore-build.sh against throwaway git repositories.
// Vercel's contract is inverted: exit 0 skips the deployment, exit 1 builds it.
const SCRIPT = resolve(__dirname, "../../../scripts/vercel-ignore-build.sh");

let repo: string;
let base: string;

// Git variables inherited from a caller (a hook, say) could point these commands at
// the developer's own repository or index; drop them all and never sign commits.
function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith("GIT_")) delete env[key];
  return env;
}

function git(...args: string[]) {
  const result = spawnSync("git", ["-c", "commit.gpgsign=false", ...args], { cwd: repo, encoding: "utf8", env: cleanEnv() });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.trim();
}

function write(path: string, content = "x\n") {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
}

function commit(message: string) {
  git("add", "-A");
  git("commit", "-q", "-m", message);
}

function decide(previousSha: string | undefined = base, extraPath?: string) {
  const env: NodeJS.ProcessEnv = { ...cleanEnv(), VERCEL_GIT_PREVIOUS_SHA: previousSha ?? "" };
  if (extraPath) env.PATH = `${extraPath}:${process.env.PATH}`;
  const result = spawnSync("bash", [SCRIPT], { cwd: repo, encoding: "utf8", env });
  return result.status === 0 ? "skip" : "build";
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "vercel-ignore-"));
  git("init", "-q");
  git("config", "user.email", "test@example.test");
  git("config", "user.name", "Test");
  write("public/asset.txt");
  write("README.md");
  write("app/page.tsx");
  commit("base");
  base = git("rev-parse", "HEAD");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("vercel-ignore-build.sh", () => {
  it("skips when only Markdown outside public/ and .github/ files changed", () => {
    write("README.md", "updated\n");
    write("docs/guide.md");
    write(".github/workflows/ci.yml");
    commit("docs");
    expect(decide()).toBe("skip");
  });

  it("builds when any app file changed", () => {
    write("README.md", "updated\n");
    write("app/page.tsx", "changed\n");
    commit("mixed");
    expect(decide()).toBe("build");
  });

  it("compares the whole push, not just the last commit", () => {
    write("app/page.tsx", "changed\n");
    commit("code");
    write("README.md", "updated\n");
    commit("docs");
    expect(decide()).toBe("build");
  });

  it("builds when Markdown under public/ changed, because it is served", () => {
    write("public/cksi/report.md");
    commit("public markdown");
    expect(decide()).toBe("build");
  });

  it("builds when a served file is renamed into a docs path", () => {
    mkdirSync(join(repo, "docs"), { recursive: true });
    renameSync(join(repo, "public/asset.txt"), join(repo, "docs/asset.md"));
    commit("move");
    expect(decide()).toBe("build");
  });

  it("skips for a non-ASCII Markdown file name", () => {
    write("docs/café.md");
    commit("accented docs");
    expect(decide()).toBe("skip");
  });

  it("skips for a Markdown file name that git would quote", () => {
    write('docs/What "done" means.md');
    commit("quoted docs");
    expect(decide()).toBe("skip");
  });

  it("builds for a redeploy of the same tree", () => {
    expect(decide()).toBe("build");
  });

  it("builds when there is no previous deployment", () => {
    write("README.md", "updated\n");
    commit("docs");
    expect(decide("")).toBe("build");
  });

  it("builds when the previous commit is unknown", () => {
    write("README.md", "updated\n");
    commit("docs");
    expect(decide("0123456789abcdef0123456789abcdef01234567")).toBe("build");
  });

  it.each([1, 2, 128])("builds when the docs-only check fails with status %i", (status) => {
    write("README.md", "updated\n");
    commit("docs");
    // A git that fails only the final, exclusion check, which is the one that can skip.
    const realGit = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
    const fakeBin = join(repo, ".fake-bin");
    mkdirSync(fakeBin);
    writeFileSync(
      join(fakeBin, "git"),
      `#!/bin/sh\ncase "$*" in *exclude*) exit ${status};; esac\nexec "${realGit}" "$@"\n`,
    );
    chmodSync(join(fakeBin, "git"), 0o755);
    expect(decide(base, fakeBin)).toBe("build");
  });
});
