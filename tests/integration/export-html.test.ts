import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { BunBundlerAdapter } from "../../src/adapters/outbound/bun-bundler";
import { BunCryptoHasher } from "../../src/adapters/outbound/crypto-hasher";
import { FsArtifactReader } from "../../src/adapters/outbound/fs-artifact-reader";
import { SelfContainedHtmlExporter } from "../../src/adapters/outbound/html-exporter";
import { FsStagingArea } from "../../src/adapters/outbound/stage-manager";
import { DEFAULT_ARTIFACT_PERMISSIONS } from "../../src/domain/policy/artifact-permissions";
import { createAppConfig } from "../../src/shared/config/app-config";
import { UI_MESSAGES } from "../../src/shared/constants/messages";

const repoRoot = resolve(import.meta.dir, "../..");
const tempDir = mkdtempSync(join(tmpdir(), "oa-export-int-"));
const config = createAppConfig({
  appVersion: "1.0.0",
  localAppDataDir: tempDir,
  exePath: process.execPath,
  packDirOverride: join(repoRoot, "packs/claude"),
  dataDirOverride: tempDir,
});

afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

describe("SelfContainedHtmlExporter", () => {
  test("produces offline self-contained HTML with SHA-256 CSP meta and reminder", async () => {
    const hasher = new BunCryptoHasher();
    const reader = new FsArtifactReader(hasher);
    const staging = new FsStagingArea(config, join(repoRoot, "src/runtime/mount.ts"));
    const bundler = new BunBundlerAdapter();
    const exporter = new SelfContainedHtmlExporter(config);

    const readRes = await reader.read(join(repoRoot, "tests/fixtures/01-counter.tsx"));
    expect(readRes.ok).toBe(true);
    if (!readRes.ok) return;

    const stageRes = await staging.stage(readRes.value);
    expect(stageRes.ok).toBe(true);
    if (!stageRes.ok) return;

    try {
      const bundleRes = await bundler.bundle(stageRes.value);
      expect(bundleRes.ok).toBe(true);
      if (!bundleRes.ok) return;

      const outPath = join(tempDir, "counter-export.html");
      const exported = await exporter.exportToFile({
        artifact: readRes.value,
        bundle: bundleRes.value,
        outputPath: outPath,
        permissions: DEFAULT_ARTIFACT_PERMISSIONS,
      });
      expect(exported.ok).toBe(true);
      expect(existsSync(outPath)).toBe(true);

      const html = await Bun.file(outPath).text();
      expect(html).toContain('<meta http-equiv="Content-Security-Policy"');
      expect(html).toContain("script-src 'sha256-");
      expect(html).toContain("connect-src 'none'");
      expect(html).toContain(UI_MESSAGES.EXPORT_REMINDER_BANNER);
      expect(html).not.toContain('src="/_oa/');
    } finally {
      await staging.cleanup(readRes.value.id);
    }
  });
});
