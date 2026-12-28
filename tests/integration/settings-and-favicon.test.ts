import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PreviewServer } from "../../src/adapters/inbound/http/preview-server";
import { JsonConsentStore } from "../../src/adapters/outbound/json-consent-store";
import { JsonSettingsStore } from "../../src/adapters/outbound/json-settings-store";
import type { Artifact, ArtifactId } from "../../src/domain/artifact/artifact";
import { DEFAULT_ARTIFACT_PERMISSIONS } from "../../src/domain/policy/artifact-permissions";
import { createAppConfig } from "../../src/shared/config/app-config";
import { CONTROL_ROUTES } from "../../src/shared/constants/http";
import { noopLogger } from "../../src/shared/logger";

const repoRoot = resolve(import.meta.dir, "../..");
const tempDir = mkdtempSync(join(tmpdir(), "oa-settings-int-"));
const config = createAppConfig({
  appVersion: "1.0.0",
  localAppDataDir: tempDir,
  exePath: process.execPath,
  packDirOverride: join(repoRoot, "packs/claude"),
  dataDirOverride: tempDir,
});

const artifact: Artifact = {
  id: "0123456789abcdef" as ArtifactId,
  absolutePath: "C:\\temp\\dashboard.tsx",
  fileName: "dashboard.tsx",
  kind: "tsx",
  source: "export default function Dashboard() { return <main />; }",
  rawSizeBytes: 56,
};

let server: PreviewServer;
let consentStore: JsonConsentStore;
let settingsStore: JsonSettingsStore;
let port = 0;

beforeAll(async () => {
  consentStore = new JsonConsentStore(config);
  settingsStore = new JsonSettingsStore(config);
  server = new PreviewServer({
    config,
    consentStore,
    settingsStore,
    controlToken: "settings-token",
    errorRuntimeJs: "window.__ERROR_RUNTIME__ = true;",
    onPermissionsUpdated: async (id, perms) => {
      await consentStore.setPermissions(id, perms);
      server.reload(id);
    },
    logger: noopLogger,
  });
  await server.start();
  port = server.getPort();
  await server.publish(
    artifact,
    { js: "console.log('dashboard');", css: "" },
    DEFAULT_ARTIFACT_PERMISSIONS,
  );
});

afterAll(async () => {
  await server.stop();
  rmSync(tempDir, { recursive: true, force: true });
});

function extractHiddenInput(html: string, name: string): string {
  const match = html.match(new RegExp(`name="${name}"\\s+value="([^"]+)"`));
  return match?.[1] ?? "";
}

describe("Settings persistence, borderless M3 UI, and favicon priority", () => {
  test("artifact HTML has no eager fallback favicon, no header bar, and default system theme", async () => {
    const res = await fetch(`http://127.0.0.1:${port}/`, {
      headers: { host: `a-${artifact.id}.localhost:${port}` },
    });
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).not.toContain('rel="icon"');
    expect(html).not.toContain("oa-bar");
    expect(html).toContain('"theme":"system"');
  });

  test("control CSS enforces M3 tonal surfaces with zero borders", async () => {
    const res = await fetch(`http://127.0.0.1:${port}${CONTROL_ROUTES.CONTROL_CSS}`, {
      headers: { host: `control.localhost:${port}` },
    });
    const css = await res.text();
    expect(res.status).toBe(200);
    expect(css).toContain("border: none");
    expect(css).toContain("--oa-surface-low");
    expect(css).toContain('[data-theme="dark"]');
    expect(css).not.toContain("1px solid");
  });

  test("settings page persists theme and permissions across JsonSettingsStore and artifact meta", async () => {
    const controlHost = `control.localhost:${port}`;
    const pageRes = await fetch(
      `http://127.0.0.1:${port}${CONTROL_ROUTES.PERMISSIONS}?id=${artifact.id}`,
      { headers: { host: controlHost } },
    );
    const pageHtml = await pageRes.text();
    expect(pageRes.status).toBe(200);
    expect(pageHtml).toContain("Artifact settings");
    expect(pageHtml).toContain('value="system"');
    expect(pageHtml).toContain('value="light"');
    expect(pageHtml).toContain('value="dark"');
    expect(pageHtml).toContain("Back to artifact");
    expect(pageHtml).toContain('<link rel="icon" type="image/png" href="data:image/png;base64,');

    const csrfToken = extractHiddenInput(pageHtml, "token");
    expect(csrfToken.length).toBeGreaterThan(10);

    const invalidRes = await fetch(`http://127.0.0.1:${port}${CONTROL_ROUTES.PERMISSIONS_UPDATE}`, {
      method: "POST",
      headers: {
        host: controlHost,
        origin: `http://${controlHost}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        artifactId: artifact.id,
        token: csrfToken,
        theme: "neon",
        allowNetwork: false,
        allowEval: false,
      }),
    });
    expect(invalidRes.status).toBe(400);

    const updateRes = await fetch(`http://127.0.0.1:${port}${CONTROL_ROUTES.PERMISSIONS_UPDATE}`, {
      method: "POST",
      headers: {
        host: controlHost,
        origin: `http://${controlHost}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        artifactId: artifact.id,
        token: csrfToken,
        theme: "dark",
        allowNetwork: true,
        allowEval: false,
      }),
    });
    expect(updateRes.status).toBe(200);
    expect(await updateRes.json()).toEqual({ ok: true });

    const reloadedSettings = new JsonSettingsStore(config);
    expect(await reloadedSettings.getTheme()).toBe("dark");
    expect(await consentStore.getPermissions(artifact.id)).toEqual({
      allowNetwork: true,
      allowEval: false,
    });

    const artifactRes = await fetch(`http://127.0.0.1:${port}/`, {
      headers: { host: `a-${artifact.id}.localhost:${port}` },
    });
    const artifactHtml = await artifactRes.text();
    expect(artifactHtml).toContain('"theme":"dark"');

    const refreshedPageRes = await fetch(
      `http://127.0.0.1:${port}${CONTROL_ROUTES.PERMISSIONS}?id=${artifact.id}`,
      { headers: { host: controlHost } },
    );
    const refreshedHtml = await refreshedPageRes.text();
    expect(refreshedHtml).toContain('data-theme="dark"');
    expect(refreshedHtml).toContain(
      'id="theme-dark" type="radio" name="theme" value="dark" checked',
    );
  });
});
