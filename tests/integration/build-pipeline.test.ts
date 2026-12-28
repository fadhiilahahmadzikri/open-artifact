import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { BunBundlerAdapter } from "../../src/adapters/outbound/bun-bundler";
import { BunImportScanner } from "../../src/adapters/outbound/bun-import-scanner";
import { BunCryptoHasher } from "../../src/adapters/outbound/crypto-hasher";
import { FsArtifactReader } from "../../src/adapters/outbound/fs-artifact-reader";
import { FsBuildCache, FsPackMetadataReader } from "../../src/adapters/outbound/fs-build-cache";
import { FsStagingArea } from "../../src/adapters/outbound/stage-manager";
import { createAppConfig } from "../../src/shared/config/app-config";
import { MAX_ARTIFACT_BYTES } from "../../src/shared/constants/artifact";

const repoRoot = resolve(import.meta.dir, "../..");
const packDir = join(repoRoot, "packs/claude");
const runtimeEntry = join(repoRoot, "src/runtime/mount.ts");

const tempDataDir = mkdtempSync(join(tmpdir(), "oa-pipeline-"));
const sourceTempDir = join(tempDataDir, "sources");

const config = createAppConfig({
  appVersion: "1.0.0",
  localAppDataDir: tempDataDir,
  exePath: process.execPath,
  packDirOverride: packDir,
  dataDirOverride: tempDataDir,
});

const hasher = new BunCryptoHasher();
const reader = new FsArtifactReader(hasher);
const scanner = new BunImportScanner();
const staging = new FsStagingArea(config, runtimeEntry);
const bundler = new BunBundlerAdapter();
const cache = new FsBuildCache(config);
const packReader = new FsPackMetadataReader(config);

beforeAll(() => {
  mkdirSync(sourceTempDir, { recursive: true });
});

afterAll(() => {
  rmSync(tempDataDir, { recursive: true, force: true });
});

describe("FsArtifactReader", () => {
  test("reads files with spaces and non-ASCII characters and strips BOM + fences", async () => {
    const filePath = join(sourceTempDir, "café widget.tsx");
    await Bun.write(
      filePath,
      "\uFEFF```tsx\nexport default function Cafe() { return <div>Espresso</div>; }\n```\n",
    );
    const result = await reader.read(filePath);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.fileName).toBe("café widget.tsx");
      expect(result.value.kind).toBe("tsx");
      expect(result.value.source).toBe(
        "export default function Cafe() { return <div>Espresso</div>; }",
      );
    }
  });

  test("returns typed errors for missing, unsupported, and oversized files", async () => {
    expect(await reader.read(join(sourceTempDir, "nope.tsx"))).toEqual({
      ok: false,
      error: "not-found",
    });

    const mdFile = join(sourceTempDir, "readme.md");
    await Bun.write(mdFile, "# Hello");
    expect(await reader.read(mdFile)).toEqual({ ok: false, error: "unsupported" });

    const bigFile = join(sourceTempDir, "huge.tsx");
    await Bun.write(bigFile, "a".repeat(MAX_ARTIFACT_BYTES + 1));
    expect(await reader.read(bigFile)).toEqual({ ok: false, error: "too-large" });
  });
});

describe("BunImportScanner", () => {
  test("detects ESM imports, dynamic imports, and require calls", async () => {
    const filePath = join(sourceTempDir, "scan.tsx");
    await Bun.write(
      filePath,
      [
        'import React from "react";',
        'import { Button } from "@/components/ui/button";',
        'const lazy = () => import("three");',
        'const legacy = require("lodash/debounce");',
        "export default function S() { return <Button>{String(!!lazy && !!legacy)}</Button>; }",
      ].join("\n"),
    );
    const readRes = await reader.read(filePath);
    expect(readRes.ok).toBe(true);
    if (readRes.ok) {
      const specs = scanner.scan(readRes.value);
      expect(specs).toContain("react");
      expect(specs).toContain("@/components/ui/button");
      expect(specs).toContain("three");
      expect(specs).toContain("lodash/debounce");
    }
  });
});

describe("Stage isolation and fixture bundling", () => {
  test("ignores hostile tsconfig.json and package.json beside the original artifact", async () => {
    const hostileFolder = join(sourceTempDir, "hostile-sibling");
    mkdirSync(hostileFolder, { recursive: true });
    await Bun.write(join(hostileFolder, "tsconfig.json"), "{ not valid json !!!");
    await Bun.write(join(hostileFolder, "package.json"), JSON.stringify({ name: "trap" }));
    const filePath = join(hostileFolder, "isolated.tsx");
    await Bun.write(
      filePath,
      'import { useState } from "react";\nexport default function Iso() { const [x] = useState(1); return <span>{x}</span>; }',
    );

    const readRes = await reader.read(filePath);
    expect(readRes.ok).toBe(true);
    if (!readRes.ok) return;

    const staged = await staging.stage(readRes.value);
    expect(staged.ok).toBe(true);
    if (!staged.ok) return;

    try {
      const bundle = await bundler.bundle(staged.value);
      expect(bundle.ok).toBe(true);
    } finally {
      await staging.cleanup(readRes.value.id);
    }
  });

  const fixturesDir = join(repoRoot, "tests/fixtures");
  const fixtureFiles = readdirSync(fixturesDir).sort();

  test("has at least 10 core fixtures", () => {
    expect(fixtureFiles.length).toBeGreaterThanOrEqual(10);
  });

  test.each(fixtureFiles)("bundles offline core fixture %s", async (file) => {
    const lockHash = await packReader.readPackLockHash();
    expect(lockHash.length).toBeGreaterThan(10);

    const readRes = await reader.read(join(fixturesDir, file));
    expect(readRes.ok).toBe(true);
    if (!readRes.ok) return;

    const staged = await staging.stage(readRes.value);
    expect(staged.ok).toBe(true);
    if (!staged.ok) return;

    try {
      const bundled = await bundler.bundle(staged.value);
      expect(bundled.ok).toBe(true);
      if (bundled.ok) {
        expect(bundled.value.js.length).toBeGreaterThan(1000);
        const buildKey = hasher.hash(`${readRes.value.source}\n${lockHash}`) as never;
        await cache.set(buildKey, bundled.value);
        const hit = await cache.get(buildKey);
        expect(hit?.js).toBe(bundled.value.js);
      }
    } finally {
      await staging.cleanup(readRes.value.id);
    }
  });

  test("invalidates pack metadata hash when host runtime changes", async () => {
    const tempPackRoot = join(tempDataDir, "pack-hash-check");
    const cfgA = createAppConfig({
      appVersion: "1.0.0",
      localAppDataDir: tempDataDir,
      exePath: process.execPath,
      packDirOverride: tempPackRoot,
      dataDirOverride: tempDataDir,
    });
    await Bun.write(cfgA.packageJsonPath, '{"dependencies":{}}');
    await Bun.write(cfgA.bunLockPath, "{}");
    await Bun.write(cfgA.compatCssPath, "");
    await Bun.write(cfgA.hostRuntimePath, "export function bootArtifact() { return 'v1'; }");
    const readerA = new FsPackMetadataReader(cfgA, hasher);
    const hashA = await readerA.readPackLockHash();

    await Bun.write(cfgA.hostRuntimePath, "export function bootArtifact() { return 'v2'; }");
    const hashB = await readerA.readPackLockHash();
    expect(hashB).not.toBe(hashA);
  });

  test("bundles artifacts referencing global React without explicit import and evaluates prelude first", async () => {
    const filePath = join(sourceTempDir, "ambient-react.tsx");
    await Bun.write(
      filePath,
      [
        "const { useState } = React;",
        "export default function AmbientCounter() {",
        "  const [count] = useState(42);",
        "  return <span>{count}</span>;",
        "}",
      ].join("\n"),
    );

    const readRes = await reader.read(filePath);
    expect(readRes.ok).toBe(true);
    if (!readRes.ok) return;

    const staged = await staging.stage(readRes.value);
    expect(staged.ok).toBe(true);
    if (!staged.ok) return;

    try {
      const entryText = await Bun.file(staged.value.entryPath).text();
      expect(entryText).toContain('import "./_oa_prelude";');
      const preludeIdx = entryText.indexOf('import "./_oa_prelude";');
      const artifactIdx = entryText.indexOf("import * as ArtifactModule");
      expect(preludeIdx).toBeGreaterThan(-1);
      expect(artifactIdx).toBeGreaterThan(preludeIdx);

      const bundled = await bundler.bundle(staged.value);
      expect(bundled.ok).toBe(true);
      if (bundled.ok) {
        expect(bundled.value.js).toContain("open-artifact-chrome");
        expect(bundled.value.js.length).toBeGreaterThan(1000);
      }
    } finally {
      await staging.cleanup(readRes.value.id);
    }
  });
});
