import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PreviewServer } from "../../src/adapters/inbound/http/preview-server";
import { JsonConsentStore } from "../../src/adapters/outbound/json-consent-store";
import type { Artifact, ArtifactId } from "../../src/domain/artifact/artifact";
import type { PackageCandidate } from "../../src/domain/dependency/dependency";
import { DEFAULT_ARTIFACT_PERMISSIONS } from "../../src/domain/policy/artifact-permissions";
import { createAppConfig } from "../../src/shared/config/app-config";
import { CONTROL_ROUTES, PREVIEW_ROUTES } from "../../src/shared/constants/http";
import { noopLogger } from "../../src/shared/logger";

const repoRoot = resolve(import.meta.dir, "../..");
const tempDir = mkdtempSync(join(tmpdir(), "oa-preview-int-"));
const config = createAppConfig({
  appVersion: "1.0.0",
  localAppDataDir: tempDir,
  exePath: process.execPath,
  packDirOverride: join(repoRoot, "packs/claude"),
  dataDirOverride: tempDir,
});

const artifact: Artifact = {
  id: "fedcba9876543210" as ArtifactId,
  absolutePath: "C:\\temp\\chart.tsx",
  fileName: "chart.tsx",
  kind: "tsx",
  source: "export default function Chart() { return <div />; }",
  rawSizeBytes: 51,
};

let server: PreviewServer;
let port = 0;

beforeAll(async () => {
  const consentStore = new JsonConsentStore(config);
  server = new PreviewServer({
    config,
    consentStore,
    controlToken: "int-token",
    errorRuntimeJs: "window.__ERROR_RUNTIME__ = true;",
    onPermissionsUpdated: async (id, perms) => {
      await consentStore.setPermissions(id, perms);
      server.reload(id);
    },
    logger: noopLogger,
  });
  await server.start();
  port = server.getPort();
});

afterAll(async () => {
  await server.stop();
  rmSync(tempDir, { recursive: true, force: true });
});

describe("PreviewServer routes and UI pages", () => {
  test("serves published artifact HTML, app.js, compat.css, and tailwind.js", async () => {
    const url = await server.publish(
      artifact,
      { js: "console.log('hello-bundle');", css: "body { margin: 0; }" },
      DEFAULT_ARTIFACT_PERMISSIONS,
    );
    expect(url.toString()).toBe(`http://a-${artifact.id}.localhost:${port}/`);

    const host = `a-${artifact.id}.localhost:${port}`;
    const htmlRes = await fetch(`http://127.0.0.1:${port}/`, { headers: { host } });
    const html = await htmlRes.text();
    expect(htmlRes.status).toBe(200);
    expect(html).toContain('id="__oa_meta__"');
    expect(html).toContain('id="root"');
    expect(html).toContain(PREVIEW_ROUTES.TAILWIND_JS);
    expect(html).toContain(PREVIEW_ROUTES.APP_JS);

    const jsRes = await fetch(`http://127.0.0.1:${port}${PREVIEW_ROUTES.APP_JS}`, {
      headers: { host },
    });
    expect(await jsRes.text()).toBe("console.log('hello-bundle');");

    const twRes = await fetch(`http://127.0.0.1:${port}${PREVIEW_ROUTES.TAILWIND_JS}`, {
      headers: { host },
    });
    expect(twRes.status).toBe(200);
    expect((await twRes.text()).length).toBeGreaterThan(10000);
  });

  test("serves build error host page using error-view runtime", async () => {
    await server.publishBuildError(artifact, { messages: ["chart.tsx:1:10 - Syntax error"] });
    const host = `a-${artifact.id}.localhost:${port}`;
    const htmlRes = await fetch(`http://127.0.0.1:${port}/`, { headers: { host } });
    const html = await htmlRes.text();
    expect(htmlRes.status).toBe(200);
    expect(html).toContain("Syntax error");
    expect(html).toContain('data-error-only="true"');
  });

  test("renders consent UI with package name, exact version, publish date, and install script flag", async () => {
    const candidates: readonly PackageCandidate[] = [
      {
        name: "three",
        version: "0.128.0",
        publishedAt: "2021-04-28T10:15:00.000Z",
        hasInstallScripts: true,
      },
    ];
    const prompt = server.createConsentPrompt(artifact, candidates);
    const res = await fetch(
      `http://127.0.0.1:${port}${CONTROL_ROUTES.CONSENT}?requestId=${prompt.requestId}`,
      { headers: { host: `control.localhost:${port}` } },
    );
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain("three");
    expect(html).toContain("0.128.0");
    expect(html).toContain("2021-04-28");
    expect(html).toContain("Install scripts");
    expect(html).toContain("Approve and install");
    expect(html).toContain("Refuse");

    // Cleanly settle prompt
    prompt.resolve("denied");
  });

  test("renders shell error page with plain-language message and Copy for AI button", async () => {
    const errUrl = await server.publishShellError("Could not open artifact", "File not found", [
      "C:\\missing.tsx",
    ]);
    const res = await fetch(`http://127.0.0.1:${port}${errUrl.pathname}${errUrl.search}`, {
      headers: { host: `control.localhost:${port}` },
    });
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain("File not found");
    expect(html).toContain("Copy for AI");
  });
});
