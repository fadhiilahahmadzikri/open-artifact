import { describe, expect, test } from "bun:test";
import type {
  ArtifactReader,
  BrowserLauncher,
  BuildCache,
  Bundler,
  ConsentGate,
  ConsentStore,
  ContentHasher,
  FileWatcher,
  ImportScanner,
  PackageStore,
  PackMetadataReader,
  PreviewHost,
  StagedArtifact,
  StagingArea,
} from "../../src/application/ports/ports";
import { OpenArtifactUseCase } from "../../src/application/use-cases/open-artifact";
import type { Artifact, ArtifactId, BuildKey } from "../../src/domain/artifact/artifact";
import type { ConsentDecision, PackageCandidate } from "../../src/domain/dependency/dependency";
import { DEFAULT_ARTIFACT_PERMISSIONS } from "../../src/domain/policy/artifact-permissions";
import { noopLogger } from "../../src/shared/logger";
import { err, ok } from "../../src/shared/result";

function makeArtifact(source = "export default function App() { return <div />; }"): Artifact {
  return {
    id: "abc123" as ArtifactId,
    absolutePath: "C:\\artifacts\\demo.tsx",
    fileName: "demo.tsx",
    kind: "tsx",
    source,
    rawSizeBytes: source.length,
  };
}

interface FakeContext {
  useCase: OpenArtifactUseCase;
  calls: string[];
  openedUrls: string[];
  installed: PackageCandidate[];
  cache: Map<string, { js: string; css: string }>;
  watcherCallback: (() => void) | null;
}

function createFakeContext(overrides?: {
  readError?: "not-found" | "unsupported" | "too-large";
  imports?: string[];
  missing?: string[];
  decision?: ConsentDecision;
  bundleFailure?: string[];
}): FakeContext {
  const calls: string[] = [];
  const openedUrls: string[] = [];
  const installed: PackageCandidate[] = [];
  const cache = new Map<string, { js: string; css: string }>();
  const ctx: FakeContext = {
    useCase: undefined as unknown as OpenArtifactUseCase,
    calls,
    openedUrls,
    installed,
    cache,
    watcherCallback: null,
  };
  const artifact = makeArtifact();
  const reader: ArtifactReader = {
    async read() {
      if (overrides?.readError) return err(overrides.readError);
      return ok(artifact);
    },
  };
  const scanner: ImportScanner = {
    scan: () => overrides?.imports ?? ["react"],
  };
  const hasher: ContentHasher = {
    hash: (v) => `h-${v.length}`,
  };
  const packReader: PackMetadataReader = {
    readPackLockHash: async () => "pack-lock-v1",
  };
  const staging: StagingArea = {
    async stage(item) {
      calls.push("stage");
      const staged: StagedArtifact = {
        artifact: item,
        entryPath: "/stage/main.tsx",
        userDir: "/stage/user",
        shimsDir: "/shims",
      };
      return ok(staged);
    },
    async cleanup() {},
  };
  const bundler: Bundler = {
    async bundle() {
      calls.push("bundle");
      if (overrides?.bundleFailure) return err({ messages: overrides.bundleFailure });
      return ok({ js: "console.log('ok')", css: "" });
    },
  };
  const buildCache: BuildCache = {
    async get(key: BuildKey) {
      return cache.get(key) ?? null;
    },
    async set(key: BuildKey, bundle) {
      cache.set(key, bundle);
    },
    async clear() {
      cache.clear();
    },
  };
  const packageStore: PackageStore = {
    async missing() {
      return overrides?.missing ?? [];
    },
    async inspect(names) {
      return ok(
        names.map((name) => ({
          name,
          version: "0.128.0",
          publishedAt: "2024-01-01T00:00:00.000Z",
          hasInstallScripts: false,
        })),
      );
    },
    async install(approved) {
      calls.push("install");
      installed.push(...approved);
      return ok(undefined);
    },
    async listInstalled() {
      return [];
    },
    async resetOnDemand() {
      return ok(undefined);
    },
  };
  const consentStore: ConsentStore = {
    async getApprovedPackages() {
      return [];
    },
    async recordApprovedPackages() {},
    async getPermissions() {
      return DEFAULT_ARTIFACT_PERMISSIONS;
    },
    async setPermissions() {},
    async resetAll() {},
  };
  const consentGate: ConsentGate = {
    async ask() {
      calls.push("consent");
      return overrides?.decision ?? "approved";
    },
  };
  const previewHost: PreviewHost = {
    async publish(item) {
      calls.push("publish");
      return new URL(`http://a-${item.id}.localhost:51000/`);
    },
    async publishBuildError(item) {
      calls.push("publishBuildError");
      return new URL(`http://a-${item.id}.localhost:51000/`);
    },
    async publishShellError() {
      calls.push("publishShellError");
      return new URL("http://control.localhost:51000/error");
    },
    reload() {
      calls.push("reload");
    },
  };
  const browserLauncher: BrowserLauncher = {
    async open(url) {
      openedUrls.push(url.toString());
    },
  };
  const fileWatcher: FileWatcher = {
    watch(_path, onChange) {
      ctx.watcherCallback = onChange;
      return { [Symbol.dispose]() {} };
    },
  };

  ctx.useCase = new OpenArtifactUseCase({
    appVersion: "1.0.0",
    reader,
    scanner,
    hasher,
    packReader,
    staging,
    bundler,
    cache: buildCache,
    packageStore,
    consentStore,
    consentGate,
    previewHost,
    browserLauncher,
    fileWatcher,
    logger: noopLogger,
  });
  return ctx;
}

describe("OpenArtifactUseCase", () => {
  test("opens a core-pack artifact, caches bundle, launches browser, and watches file", async () => {
    const ctx = createFakeContext();
    const res = await ctx.useCase.execute({
      filePath: "C:\\artifacts\\demo.tsx",
      appWindow: false,
      watch: true,
      openBrowser: true,
      fromShell: false,
    });
    expect(res.ok).toBe(true);
    expect(ctx.calls).toEqual(["stage", "bundle", "publish"]);
    expect(ctx.openedUrls).toEqual(["http://a-abc123.localhost:51000/"]);
    expect(ctx.cache.size).toBe(1);

    // Second open hits cache instead of re-bundling
    ctx.calls.length = 0;
    const second = await ctx.useCase.execute({
      filePath: "C:\\artifacts\\demo.tsx",
      appWindow: false,
      watch: false,
      openBrowser: false,
      fromShell: false,
    });
    expect(second.ok).toBe(true);
    expect(ctx.calls).toEqual(["publish"]);
  });

  test("rejects forbidden imports before consent or bundling", async () => {
    const ctx = createFakeContext({ imports: ["node:fs"] });
    const res = await ctx.useCase.execute({
      filePath: "C:\\artifacts\\demo.tsx",
      appWindow: false,
      watch: false,
      openBrowser: true,
      fromShell: true,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("BUILD_FAILED");
    expect(ctx.calls).toContain("publishBuildError");
    expect(ctx.calls).not.toContain("bundle");
  });

  test("installs missing packages only after consent approval", async () => {
    const ctx = createFakeContext({ missing: ["three"], decision: "approved" });
    const res = await ctx.useCase.execute({
      filePath: "C:\\artifacts\\demo.tsx",
      appWindow: false,
      watch: false,
      openBrowser: true,
      fromShell: false,
    });
    expect(res.ok).toBe(true);
    expect(ctx.installed.map((p) => p.name)).toEqual(["three"]);
  });

  test("aborts without installing when consent is denied", async () => {
    const ctx = createFakeContext({ missing: ["three"], decision: "denied" });
    const res = await ctx.useCase.execute({
      filePath: "C:\\artifacts\\demo.tsx",
      appWindow: false,
      watch: false,
      openBrowser: true,
      fromShell: false,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("CONSENT_REFUSED");
    expect(ctx.installed).toEqual([]);
    expect(ctx.calls).not.toContain("bundle");
  });

  test("maps missing file to FILE_NOT_FOUND and shows shell error when --from-shell", async () => {
    const ctx = createFakeContext({ readError: "not-found" });
    const res = await ctx.useCase.execute({
      filePath: "C:\\missing.tsx",
      appWindow: false,
      watch: false,
      openBrowser: true,
      fromShell: true,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("FILE_NOT_FOUND");
    expect(ctx.calls).toContain("publishShellError");
    expect(ctx.openedUrls).toEqual(["http://control.localhost:51000/error"]);
  });

  test("surfaces build error in preview host and recovers on next watcher save", async () => {
    let fail = true;
    const ctx = createFakeContext({ bundleFailure: ["Unexpected token"] });
    const artifact = makeArtifact();
    const useCase = new OpenArtifactUseCase({
      appVersion: "1.0.0",
      reader: {
        async read() {
          return ok(artifact);
        },
      },
      scanner: { scan: () => ["react"] },
      hasher: { hash: (v) => `h-${v.length}` },
      packReader: { readPackLockHash: async () => "pack-lock-v1" },
      staging: {
        async stage(item) {
          return ok({
            artifact: item,
            entryPath: "/s/main.tsx",
            userDir: "/s/user",
            shimsDir: "/sh",
          });
        },
        async cleanup() {},
      },
      bundler: {
        async bundle() {
          return fail ? err({ messages: ["Syntax error at line 1"] }) : ok({ js: "ok", css: "" });
        },
      },
      cache: {
        async get() {
          return null;
        },
        async set() {},
        async clear() {},
      },
      packageStore: {
        async missing() {
          return [];
        },
        async inspect() {
          return ok([]);
        },
        async install() {
          return ok(undefined);
        },
        async listInstalled() {
          return [];
        },
        async resetOnDemand() {
          return ok(undefined);
        },
      },
      consentStore: {
        async getApprovedPackages() {
          return [];
        },
        async recordApprovedPackages() {},
        async getPermissions() {
          return DEFAULT_ARTIFACT_PERMISSIONS;
        },
        async setPermissions() {},
        async resetAll() {},
      },
      consentGate: {
        async ask() {
          return "approved";
        },
      },
      previewHost: {
        async publish() {
          ctx.calls.push("publish");
          return new URL("http://a-abc123.localhost:51000/");
        },
        async publishBuildError() {
          ctx.calls.push("publishBuildError");
          return new URL("http://a-abc123.localhost:51000/");
        },
        async publishShellError() {
          return new URL("http://control.localhost:51000/error");
        },
        reload() {
          ctx.calls.push("reload");
        },
      },
      browserLauncher: {
        async open(u) {
          ctx.openedUrls.push(u.toString());
        },
      },
      fileWatcher: {
        watch(_p, onChange) {
          ctx.watcherCallback = onChange;
          return { [Symbol.dispose]() {} };
        },
      },
      logger: noopLogger,
    });

    const initial = await useCase.execute({
      filePath: "C:\\artifacts\\demo.tsx",
      appWindow: false,
      watch: true,
      openBrowser: true,
      fromShell: false,
    });
    expect(initial.ok).toBe(false);
    expect(ctx.calls).toEqual(["publishBuildError"]);

    fail = false;
    ctx.watcherCallback?.();
    for (let i = 0; i < 20 && !ctx.calls.includes("reload"); i++) {
      await Bun.sleep(1);
    }
    expect(ctx.calls).toEqual(["publishBuildError", "publish", "reload"]);
  });
});
