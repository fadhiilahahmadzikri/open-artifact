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
import { CONTROL_ROUTES, HTTP_HEADERS } from "../../src/shared/constants/http";
import { noopLogger } from "../../src/shared/logger";

const repoRoot = resolve(import.meta.dir, "../..");
const tempDir = mkdtempSync(join(tmpdir(), "oa-http-sec-"));
const config = createAppConfig({
  appVersion: "1.0.0",
  localAppDataDir: tempDir,
  exePath: process.execPath,
  packDirOverride: join(repoRoot, "packs/claude"),
  dataDirOverride: tempDir,
});

const artifact: Artifact = {
  id: "0123456789abcdef" as ArtifactId,
  absolutePath: "C:\\temp\\test.tsx",
  fileName: "test.tsx",
  kind: "tsx",
  source: "export default function Test() { return <div />; }",
  rawSizeBytes: 50,
};

let server: PreviewServer;
let port = 0;

beforeAll(async () => {
  const consentStore = new JsonConsentStore(config);
  server = new PreviewServer({
    config,
    consentStore,
    controlToken: "secret-daemon-token",
    errorRuntimeJs: "console.log('error-runtime');",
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
    { js: "console.log('app');", css: "" },
    DEFAULT_ARTIFACT_PERMISSIONS,
  );
});

afterAll(async () => {
  await server.stop();
  rmSync(tempDir, { recursive: true, force: true });
});

async function rawLoopbackFetch(
  path: string,
  init?: { host?: string; method?: string; headers?: Record<string, string>; body?: string },
) {
  return fetch(`http://127.0.0.1:${port}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      ...(init?.host ? { [HTTP_HEADERS.HOST]: init.host } : {}),
      ...init?.headers,
    },
    body: init?.body,
  });
}

describe("PreviewServer security isolation", () => {
  test("binds strictly to 127.0.0.1 loopback", () => {
    expect(server.getHostname()).toBe("127.0.0.1");
    expect(port).toBeGreaterThan(0);
  });

  test("rejects unexpected Host headers (DNS rebinding protection)", async () => {
    const res = await rawLoopbackFetch("/", { host: "evil.example:80" });
    expect(res.status).toBe(403);
    const ipHost = await rawLoopbackFetch("/");
    expect(ipHost.status).toBe(403);
  });

  test("sends strict CSP and no CORS headers on artifact origin", async () => {
    const res = await rawLoopbackFetch("/", { host: `a-${artifact.id}.localhost:${port}` });
    expect(res.status).toBe(200);
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("connect-src 'self' blob: data:");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("https:");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  test("blocks control endpoints from an artifact origin", async () => {
    const res = await rawLoopbackFetch(CONTROL_ROUTES.CONSENT, {
      host: `a-${artifact.id}.localhost:${port}`,
    });
    expect(res.status).toBe(404);

    const apiRes = await rawLoopbackFetch(CONTROL_ROUTES.API_STATUS, {
      host: `a-${artifact.id}.localhost:${port}`,
      headers: { Authorization: "Bearer secret-daemon-token" },
    });
    expect(apiRes.status).toBe(404);
  });

  test("requires bearer token on control API and rejects wrong token", async () => {
    const unauth = await rawLoopbackFetch(CONTROL_ROUTES.API_STATUS, {
      host: `control.localhost:${port}`,
    });
    expect(unauth.status).toBe(401);

    const bad = await rawLoopbackFetch(CONTROL_ROUTES.API_STATUS, {
      host: `control.localhost:${port}`,
      headers: { Authorization: "Bearer wrong-token" },
    });
    expect(bad.status).toBe(401);

    const okRes = await rawLoopbackFetch(CONTROL_ROUTES.API_STATUS, {
      host: `control.localhost:${port}`,
      headers: { Authorization: "Bearer secret-daemon-token" },
    });
    expect(okRes.status).toBe(200);
  });

  test("consent POST rejects missing CSRF token and rejects cross-origin artifact Origin header", async () => {
    const candidates: readonly PackageCandidate[] = [
      {
        name: "three",
        version: "0.128.0",
        publishedAt: "2021-04-28T00:00:00.000Z",
        hasInstallScripts: false,
      },
    ];
    const req = server.createConsentPrompt(artifact, candidates);

    const crossOriginAttempt = await rawLoopbackFetch(CONTROL_ROUTES.CONSENT_DECIDE, {
      method: "POST",
      host: `control.localhost:${port}`,
      headers: {
        "Content-Type": "application/json",
        Origin: `http://a-${artifact.id}.localhost:${port}`,
      },
      body: JSON.stringify({
        requestId: req.requestId,
        token: req.csrfToken,
        decision: "approved",
      }),
    });
    expect(crossOriginAttempt.status).toBe(403);

    const badCsrfAttempt = await rawLoopbackFetch(CONTROL_ROUTES.CONSENT_DECIDE, {
      method: "POST",
      host: `control.localhost:${port}`,
      headers: {
        "Content-Type": "application/json",
        Origin: `http://control.localhost:${port}`,
      },
      body: JSON.stringify({
        requestId: req.requestId,
        token: "forged-token",
        decision: "approved",
      }),
    });
    expect(badCsrfAttempt.status).toBe(403);

    const validDecision = await rawLoopbackFetch(CONTROL_ROUTES.CONSENT_DECIDE, {
      method: "POST",
      host: `control.localhost:${port}`,
      headers: {
        "Content-Type": "application/json",
        Origin: `http://control.localhost:${port}`,
      },
      body: JSON.stringify({ requestId: req.requestId, token: req.csrfToken, decision: "denied" }),
    });
    expect(validDecision.status).toBe(200);
    expect(await req.decisionPromise).toBe("denied");
  });

  test("artifact origin has no permissions mutation endpoint", async () => {
    const postRes = await rawLoopbackFetch("/_oa/permissions", {
      method: "POST",
      host: `a-${artifact.id}.localhost:${port}`,
      body: JSON.stringify({ allowNetwork: true, allowEval: true }),
    });
    expect(postRes.status).toBe(405);

    const getRes = await rawLoopbackFetch("/_oa/permissions", {
      method: "GET",
      host: `a-${artifact.id}.localhost:${port}`,
    });
    expect(getRes.status).toBe(404);
  });
});
