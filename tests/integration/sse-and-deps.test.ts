import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PreviewServer } from "../../src/adapters/inbound/http/preview-server";
import { JsonConsentStore } from "../../src/adapters/outbound/json-consent-store";
import { BunPackageStore } from "../../src/adapters/outbound/package-store/bun-package-store";
import type { Artifact, ArtifactId } from "../../src/domain/artifact/artifact";
import { DEFAULT_ARTIFACT_PERMISSIONS } from "../../src/domain/policy/artifact-permissions";
import { createAppConfig } from "../../src/shared/config/app-config";
import { PREVIEW_ROUTES } from "../../src/shared/constants/http";
import { noopLogger } from "../../src/shared/logger";

const repoRoot = resolve(import.meta.dir, "../..");
const tempDir = mkdtempSync(join(tmpdir(), "oa-sse-deps-"));
const packDir = join(tempDir, "pack");

const config = createAppConfig({
  appVersion: "1.0.0",
  localAppDataDir: tempDir,
  exePath: process.execPath,
  packDirOverride: packDir,
  dataDirOverride: tempDir,
});

const artifact: Artifact = {
  id: "1122334455667788" as ArtifactId,
  absolutePath: "C:\\temp\\live.tsx",
  fileName: "live.tsx",
  kind: "tsx",
  source: "export default function Live() { return <div />; }",
  rawSizeBytes: 50,
};

let server: PreviewServer;
let port = 0;

beforeAll(async () => {
  mkdirSync(join(packDir, "node_modules/react"), { recursive: true });
  mkdirSync(join(packDir, "node_modules/clsx"), { recursive: true });
  await Bun.write(
    join(packDir, "node_modules/react/package.json"),
    JSON.stringify({ name: "react", version: "18.3.1" }),
  );
  await Bun.write(
    join(packDir, "node_modules/clsx/package.json"),
    JSON.stringify({ name: "clsx", version: "2.1.1" }),
  );
  await Bun.write(
    join(packDir, "package.json"),
    JSON.stringify({
      name: "test-pack",
      private: true,
      dependencies: { react: "18.3.1", clsx: "2.1.1" },
    }),
  );

  const consentStore = new JsonConsentStore(config);
  server = new PreviewServer({
    config,
    consentStore,
    controlToken: "sse-token",
    errorRuntimeJs: "console.log('err');",
    logger: noopLogger,
  });
  await server.start();
  port = server.getPort();
  await server.publish(artifact, { js: "console.log(1);", css: "" }, DEFAULT_ARTIFACT_PERMISSIONS);
});

afterAll(async () => {
  await server.stop();
  rmSync(tempDir, { recursive: true, force: true });
});

describe("SSE reload events and deps reset", () => {
  test("emits connected, build-error, and reload events over SSE", async () => {
    const res = await fetch(`http://127.0.0.1:${port}${PREVIEW_ROUTES.EVENTS}`, {
      headers: { host: `a-${artifact.id}.localhost:${port}` },
    });
    expect(res.status).toBe(200);
    const reader = res.body?.getReader();
    expect(reader).toBeDefined();
    if (!reader) return;

    const decoder = new TextDecoder();
    const first = await reader.read();
    expect(decoder.decode(first.value)).toContain("event: connected");

    await server.publishBuildError(artifact, { messages: ["Syntax error"] });
    server.reload(artifact.id);
    const second = await reader.read();
    expect(decoder.decode(second.value)).toContain("event: build-error");

    await server.publish(
      artifact,
      { js: "console.log(2);", css: "" },
      DEFAULT_ARTIFACT_PERMISSIONS,
    );
    server.reload(artifact.id);
    const third = await reader.read();
    expect(decoder.decode(third.value)).toContain("event: reload");

    await reader.cancel();
  });

  test("resetOnDemand removes non-core packages while preserving core pack", async () => {
    const store = new BunPackageStore(config, new Set(["react"]));
    const before = await store.listInstalled();
    expect(before).toEqual([
      { name: "clsx", version: "2.1.1", isCore: false },
      { name: "react", version: "18.3.1", isCore: true },
    ]);

    const res = await store.resetOnDemand();
    expect(res.ok).toBe(true);

    const after = await store.listInstalled();
    expect(after).toEqual([{ name: "react", version: "18.3.1", isCore: true }]);
    expect(existsSync(join(packDir, "node_modules/clsx/package.json"))).toBe(false);
    expect(existsSync(join(packDir, "node_modules/react/package.json"))).toBe(true);
    void repoRoot;
  });
});
