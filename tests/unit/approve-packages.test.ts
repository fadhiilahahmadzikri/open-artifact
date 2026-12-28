import { describe, expect, test } from "bun:test";
import { ApprovePackagesUseCase } from "../../src/application/use-cases/approve-packages";
import type { ArtifactId } from "../../src/domain/artifact/artifact";
import type { PackageCandidate } from "../../src/domain/dependency/dependency";
import { err, ok } from "../../src/shared/result";

const sampleCandidates: readonly PackageCandidate[] = [
  {
    name: "three",
    version: "0.128.0",
    publishedAt: "2021-04-28T00:00:00.000Z",
    hasInstallScripts: false,
  },
];

describe("ApprovePackagesUseCase", () => {
  test("returns CONSENT_REFUSED and skips install when decision is denied", async () => {
    let installed = false;
    let recorded = false;
    const useCase = new ApprovePackagesUseCase({
      packageStore: {
        async missing() {
          return [];
        },
        async inspect() {
          return ok([]);
        },
        async install() {
          installed = true;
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
        async recordApprovedPackages() {
          recorded = true;
        },
        async getPermissions() {
          return { allowNetwork: false, allowEval: false };
        },
        async setPermissions() {},
        async resetAll() {},
      },
    });

    const result = await useCase.execute("a1" as ArtifactId, sampleCandidates, "denied");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("CONSENT_REFUSED");
      expect(result.error.missingPackages).toEqual(["three@0.128.0"]);
    }
    expect(installed).toBe(false);
    expect(recorded).toBe(false);
  });

  test("returns INSTALL_FAILED when package installation fails", async () => {
    const useCase = new ApprovePackagesUseCase({
      packageStore: {
        async missing() {
          return [];
        },
        async inspect() {
          return ok([]);
        },
        async install() {
          return err("Network offline");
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
          return { allowNetwork: false, allowEval: false };
        },
        async setPermissions() {},
        async resetAll() {},
      },
    });

    const result = await useCase.execute("a1" as ArtifactId, sampleCandidates, "approved");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INSTALL_FAILED");
  });

  test("installs packages and records approval when approved", async () => {
    const recorded: string[] = [];
    const useCase = new ApprovePackagesUseCase({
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
        async recordApprovedPackages(_id, names) {
          recorded.push(...names);
        },
        async getPermissions() {
          return { allowNetwork: false, allowEval: false };
        },
        async setPermissions() {},
        async resetAll() {},
      },
    });

    const result = await useCase.execute("a1" as ArtifactId, sampleCandidates, "approved");
    expect(result).toEqual(ok(undefined));
    expect(recorded).toEqual(["three"]);
  });
});
