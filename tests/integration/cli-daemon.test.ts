import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { CLI_EXIT_CODES } from "../../src/shared/constants/cli";

const repoRoot = resolve(import.meta.dir, "../..");
const tempDir = mkdtempSync(join(tmpdir(), "oa-cli-int-"));

afterAll(async () => {
  // Ensure test daemon is stopped before cleaning temp directory
  Bun.spawnSync(["bun", "run", join(repoRoot, "src/main.ts"), "daemon", "stop"], {
    cwd: repoRoot,
    env: { ...process.env, OA_DATA_DIR: tempDir },
  });
  rmSync(tempDir, { recursive: true, force: true });
});

function runCli(args: string[]) {
  return Bun.spawnSync(["bun", "run", join(repoRoot, "src/main.ts"), ...args], {
    cwd: repoRoot,
    env: { ...process.env, OA_DATA_DIR: tempDir },
    stdout: "pipe",
    stderr: "pipe",
  });
}

describe("CLI end-to-end flows", () => {
  test("prints --version and --help with exit 0", () => {
    const v = runCli(["--version"]);
    expect(v.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(v.stdout.toString()).toContain("open-artifact");

    const h = runCli(["--help"]);
    expect(h.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(h.stdout.toString()).toContain("Usage:");
  });

  test("returns exit code 3 on missing file", () => {
    const missing = runCli(["-f", join(tempDir, "does-not-exist.tsx")]);
    expect(missing.exitCode).toBe(CLI_EXIT_CODES.FILE_ERROR);
    expect(missing.stderr.toString().trim().length).toBeGreaterThan(0);
  });

  test("runs doctor and deps list offline", () => {
    const doc = runCli(["doctor"]);
    expect(doc.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(doc.stdout.toString()).toContain("Pack healthy:");

    const deps = runCli(["deps", "list"]);
    expect(deps.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(deps.stdout.toString()).toContain("react@18.3.1");
  });

  test("exports fixture to standalone HTML beside output path", () => {
    const outHtml = join(tempDir, "cli-counter.html");
    const res = runCli(["export", join(repoRoot, "tests/fixtures/01-counter.tsx"), "-o", outHtml]);
    expect(res.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(existsSync(outHtml)).toBe(true);
  });

  test("starts daemon on open --no-browser, serves status, and stops cleanly", () => {
    const openRes = runCli([
      "open",
      join(repoRoot, "tests/fixtures/01-counter.tsx"),
      "--no-browser",
      "--no-watch",
    ]);
    expect(openRes.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(openRes.stdout.toString()).toContain(".localhost:");

    const status = runCli(["daemon", "status"]);
    expect(status.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(status.stdout.toString()).toContain("Running");

    const stopped = runCli(["daemon", "stop"]);
    expect(stopped.exitCode).toBe(CLI_EXIT_CODES.SUCCESS);
    expect(stopped.stdout.toString()).toContain("Stopped");
  });
});
