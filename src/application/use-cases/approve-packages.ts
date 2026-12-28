import type { ArtifactId } from "../../domain/artifact/artifact";
import type { ConsentDecision, PackageCandidate } from "../../domain/dependency/dependency";
import { UI_MESSAGES } from "../../shared/constants/messages";
import { type AppFailure, createFailure } from "../../shared/errors";
import { err, ok, type Result } from "../../shared/result";
import type { ConsentStore, PackageStore } from "../ports/ports";

export interface ApprovePackagesDeps {
  readonly packageStore: PackageStore;
  readonly consentStore: ConsentStore;
}

export class ApprovePackagesUseCase {
  private readonly deps: ApprovePackagesDeps;

  constructor(deps: ApprovePackagesDeps) {
    this.deps = deps;
  }

  async execute(
    artifactId: ArtifactId,
    candidates: readonly PackageCandidate[],
    decision: ConsentDecision,
  ): Promise<Result<void, AppFailure>> {
    if (decision === "denied") {
      return err(
        createFailure("CONSENT_REFUSED", UI_MESSAGES.CONSENT_REFUSED_STATE, {
          missingPackages: candidates.map((c) => `${c.name}@${c.version}`),
        }),
      );
    }

    const installResult = await this.deps.packageStore.install(candidates);
    if (!installResult.ok) {
      return err(createFailure("INSTALL_FAILED", installResult.error));
    }

    await this.deps.consentStore.recordApprovedPackages(
      artifactId,
      candidates.map((c) => c.name),
    );
    return ok(undefined);
  }
}
