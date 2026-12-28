import { describe, expect, test } from "bun:test";
import { DoctorUseCase } from "../../src/application/use-cases/doctor";
import { ManageDepsUseCase } from "../../src/application/use-cases/manage-deps";
import { ok } from "../../src/shared/result";

describe("ManageDepsUseCase", () => {
  test("lists installed dependencies and resets on-demand state", async () => {
    let clearedCache = false;
    let resetConsent = false;
    let resetPack = false;
    const useCase = new ManageDepsUseCase({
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
          return [
            { name: "react", version: "18.3.1", isCore: true },
            { name: "three", version: "0.128.0", isCore: false },
          ];
        },
        async resetOnDemand() {
          resetPack = true;
          return ok(undefined);
        },
      },
      consentStore: {
        async getApprovedPackages() {
          return [];
        },
        async recordApprovedPackages() {},
        async getPermissions() {
          return { allowNetwork: false, allowEval: false };
        },
        async setPermissions() {},
        async resetAll() {
          resetConsent = true;
        },
      },
      cache: {
        async get() {
          return null;
        },
        async set() {},
        async clear() {
          clearedCache = true;
        },
      },
    });

    const listed = await useCase.list();
    expect(listed).toEqual(
      ok([
        { name: "react", version: "18.3.1", isCore: true },
        { name: "three", version: "0.128.0", isCore: false },
      ]),
    );

    const reset = await useCase.reset();
    expect(reset).toEqual(ok(undefined));
    expect(resetPack).toBe(true);
    expect(resetConsent).toBe(true);
    expect(clearedCache).toBe(true);
  });
});

describe("DoctorUseCase", () => {
  test("returns structured diagnostic report", async () => {
    const report = {
      appVersion: "1.0.0",
      runtimeVersion: "1.4.5",
      packHealthy: true,
      packPath: "C:\\Users\\Ada\\AppData\\Local\\OpenArtifact\\packs\\claude",
      registryRegistered: true,
      daemonRunning: false,
      daemonPort: null,
      issues: [],
    };
    const useCase = new DoctorUseCase({
      inspector: {
        async inspect() {
          return report;
        },
      },
    });
    expect(await useCase.execute()).toEqual(report);
  });
});
