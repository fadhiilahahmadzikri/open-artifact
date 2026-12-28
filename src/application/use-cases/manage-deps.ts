import type { InstalledPackage } from "../../domain/dependency/dependency";
import { type AppFailure, createFailure } from "../../shared/errors";
import { err, ok, type Result } from "../../shared/result";
import type { BuildCache, ConsentStore, PackageStore } from "../ports/ports";

export interface ManageDepsDeps {
  readonly packageStore: PackageStore;
  readonly consentStore: ConsentStore;
  readonly cache: BuildCache;
}

export class ManageDepsUseCase {
  private readonly deps: ManageDepsDeps;

  constructor(deps: ManageDepsDeps) {
    this.deps = deps;
  }

  async list(): Promise<Result<readonly InstalledPackage[], AppFailure>> {
    const packages = await this.deps.packageStore.listInstalled();
    return ok(packages);
  }

  async reset(): Promise<Result<void, AppFailure>> {
    const resetRes = await this.deps.packageStore.resetOnDemand();
    if (!resetRes.ok) {
      return err(createFailure("UNEXPECTED", resetRes.error));
    }
    await this.deps.consentStore.resetAll();
    await this.deps.cache.clear();
    return ok(undefined);
  }
}
