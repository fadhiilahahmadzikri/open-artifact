import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BunPackageStore } from "../../src/adapters/outbound/package-store/bun-package-store";
import { createAppConfig } from "../../src/shared/config/app-config";
import { MINIMUM_RELEASE_AGE_SECONDS } from "../../src/shared/constants/security";

const tempRoot = mkdtempSync(join(tmpdir(), "oa-pkg-sec-"));
const packDir = join(tempRoot, "pack");
let registryServer: ReturnType<typeof Bun.serve> | null = null;
let store: BunPackageStore;

beforeAll(async () => {
  mkdirSync(join(packDir, "node_modules/react"), { recursive: true });
  await Bun.write(
    join(packDir, "node_modules/react/package.json"),
    JSON.stringify({ name: "react", version: "18.3.1" }),
  );
  await Bun.write(
    join(packDir, "package.json"),
    JSON.stringify({ name: "test-pack", private: true, dependencies: { react: "18.3.1" } }),
  );
  await Bun.write(
    join(packDir, "on-demand.json"),
    JSON.stringify({ packages: { three: "0.128.0" } }),
  );

  const now = Date.now();
  const oldDate = new Date(now - (MINIMUM_RELEASE_AGE_SECONDS + 86400) * 1000).toISOString();
  const freshDate = new Date(now - 3600 * 1000).toISOString();

  registryServer = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(req) {
      const pathname = new URL(req.url).pathname;
      if (pathname === "/three") {
        return Response.json({
          name: "three",
          time: { "0.128.0": oldDate, "0.999.0": freshDate },
          versions: {
            "0.128.0": { version: "0.128.0" },
            "0.999.0": { version: "0.999.0" },
          },
        });
      }
      if (pathname === "/scripted-pkg") {
        return Response.json({
          name: "scripted-pkg",
          time: { "1.0.0": oldDate, "2.0.0": freshDate },
          versions: {
            "1.0.0": { version: "1.0.0", scripts: { postinstall: "node evil.js" } },
            "2.0.0": { version: "2.0.0" },
          },
        });
      }
      if (pathname === "/too-new-only") {
        return Response.json({
          name: "too-new-only",
          time: { "0.0.1": freshDate },
          versions: { "0.0.1": { version: "0.0.1" } },
        });
      }
      return new Response("Not Found", { status: 404 });
    },
  });

  const baseConfig = createAppConfig({
    appVersion: "1.0.0",
    localAppDataDir: tempRoot,
    exePath: process.execPath,
    packDirOverride: packDir,
    dataDirOverride: tempRoot,
  });

  store = new BunPackageStore({
    ...baseConfig,
    npmRegistryBaseUrl: `http://127.0.0.1:${registryServer.port}`,
  });
});

afterAll(() => {
  registryServer?.stop(true);
  rmSync(tempRoot, { recursive: true, force: true });
});

describe("BunPackageStore security policy", () => {
  test("detects missing packages not in node_modules", async () => {
    expect(await store.missing(["react", "three"])).toEqual(["three"]);
  });

  test("resolves pinned version from on-demand.json and exposes install script flag", async () => {
    const inspected = await store.inspect(["three", "scripted-pkg"]);
    expect(inspected.ok).toBe(true);
    if (!inspected.ok) return;
    expect(inspected.value[0]?.name).toBe("three");
    expect(inspected.value[0]?.version).toBe("0.128.0");
    expect(inspected.value[0]?.hasInstallScripts).toBe(false);

    expect(inspected.value[1]?.name).toBe("scripted-pkg");
    expect(inspected.value[1]?.version).toBe("1.0.0");
    expect(inspected.value[1]?.hasInstallScripts).toBe(true);
  });

  test("refuses packages with no version meeting the 14-day release-age gate", async () => {
    const inspected = await store.inspect(["too-new-only"]);
    expect(inspected.ok).toBe(false);
  });
});
