import type { Artifact, BuildKey } from "../../domain/artifact/artifact";
import { partitionSpecifiers } from "../../domain/dependency/dependency";
import type { ArtifactPermissions } from "../../domain/policy/artifact-permissions";
import { UI_MESSAGES } from "../../shared/constants/messages";
import { type AppFailure, createFailure } from "../../shared/errors";
import { err, ok, type Result } from "../../shared/result";
import type {
  ArtifactReadError,
  ArtifactReader,
  BuildCache,
  BuildFailure,
  Bundle,
  Bundler,
  ConsentGate,
  ConsentStore,
  ContentHasher,
  ImportScanner,
  PackageStore,
  PackMetadataReader,
  StagingArea,
} from "../ports/ports";
import { ApprovePackagesUseCase } from "./approve-packages";

export interface PipelineDeps {
  readonly appVersion: string;
  readonly reader: ArtifactReader;
  readonly scanner: ImportScanner;
  readonly hasher: ContentHasher;
  readonly packReader: PackMetadataReader;
  readonly staging: StagingArea;
  readonly bundler: Bundler;
  readonly cache: BuildCache;
  readonly packageStore: PackageStore;
  readonly consentStore: ConsentStore;
  readonly consentGate: ConsentGate;
  readonly onInstallError?: (id: Artifact["id"], error: string) => void;
}

export interface PreparedArtifact {
  readonly artifact: Artifact;
  readonly bundle: Bundle;
  readonly permissions: ArtifactPermissions;
}

export type PipelineFailure =
  | { readonly kind: "app"; readonly failure: AppFailure }
  | { readonly kind: "build"; readonly artifact: Artifact; readonly buildFailure: BuildFailure };

export function mapReadFailure(reason: ArtifactReadError, filePath: string): AppFailure {
  if (reason === "not-found") {
    return createFailure("FILE_NOT_FOUND", `${UI_MESSAGES.FILE_NOT_FOUND_MESSAGE} (${filePath})`);
  }
  if (reason === "unsupported") {
    return createFailure(
      "UNSUPPORTED_FILE",
      `${UI_MESSAGES.UNSUPPORTED_FILE_MESSAGE} (${filePath})`,
    );
  }
  return createFailure("FILE_TOO_LARGE", `${UI_MESSAGES.FILE_TOO_LARGE_MESSAGE} (${filePath})`);
}

export async function prepareArtifactBundle(
  deps: PipelineDeps,
  filePath: string,
): Promise<Result<PreparedArtifact, PipelineFailure>> {
  const readResult = await deps.reader.read(filePath);
  if (!readResult.ok) {
    return err({ kind: "app", failure: mapReadFailure(readResult.error, filePath) });
  }
  const artifact = readResult.value;
  const specifiers = deps.scanner.scan(artifact);
  const partition = partitionSpecifiers(specifiers);

  if (partition.rejected.length > 0) {
    const messages = partition.rejected.map((spec) => `Blocked import: ${spec}`);
    return err({ kind: "build", artifact, buildFailure: { messages } });
  }

  const missingNames = await deps.packageStore.missing(partition.packages);
  if (missingNames.length > 0) {
    const inspectRes = await deps.packageStore.inspect(missingNames);
    if (!inspectRes.ok) {
      return err({
        kind: "app",
        failure: createFailure("INSTALL_FAILED", inspectRes.error, {
          missingPackages: missingNames,
        }),
      });
    }
    const candidates = inspectRes.value;
    const decision = await deps.consentGate.ask(artifact, candidates);
    const approveUseCase = new ApprovePackagesUseCase({
      packageStore: deps.packageStore,
      consentStore: deps.consentStore,
    });
    const approvalResult = await approveUseCase.execute(artifact.id, candidates, decision);
    if (!approvalResult.ok) {
      if (approvalResult.error.code === "INSTALL_FAILED") {
        deps.onInstallError?.(artifact.id, approvalResult.error.message);
      }
      return err({ kind: "app", failure: approvalResult.error });
    }
  }

  const permissions = await deps.consentStore.getPermissions(artifact.id);
  const packLockHash = await deps.packReader.readPackLockHash();
  const key = deps.hasher.hash(
    `${artifact.source}\n${packLockHash}\n${deps.appVersion}`,
  ) as BuildKey;

  const cached = await deps.cache.get(key);
  if (cached) {
    return ok({ artifact, bundle: cached, permissions });
  }

  const stageRes = await deps.staging.stage(artifact);
  if (!stageRes.ok) {
    return err({
      kind: "app",
      failure: createFailure("BUILD_FAILED", stageRes.error),
    });
  }

  const bundleRes = await deps.bundler.bundle(stageRes.value);
  if (!bundleRes.ok) {
    return err({ kind: "build", artifact, buildFailure: bundleRes.error });
  }

  await deps.cache.set(key, bundleRes.value);
  return ok({ artifact, bundle: bundleRes.value, permissions });
}
