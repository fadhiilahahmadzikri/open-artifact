import type { ArtifactId } from "../../domain/artifact/artifact";
import type { ArtifactPermissions } from "../../domain/policy/artifact-permissions";
import type { ConsentStore, PreviewHost } from "../ports/ports";

export interface ManagePermissionsDeps {
  readonly consentStore: ConsentStore;
  readonly previewHost: PreviewHost;
}

export class ManagePermissionsUseCase {
  private readonly deps: ManagePermissionsDeps;

  constructor(deps: ManagePermissionsDeps) {
    this.deps = deps;
  }

  async update(artifactId: ArtifactId, permissions: ArtifactPermissions): Promise<void> {
    await this.deps.consentStore.setPermissions(artifactId, permissions);
    this.deps.previewHost.reload(artifactId);
  }
}
