import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import type { ConsentStore } from "../../application/ports/ports";
import type { ArtifactId } from "../../domain/artifact/artifact";
import {
  type ArtifactPermissions,
  DEFAULT_ARTIFACT_PERMISSIONS,
} from "../../domain/policy/artifact-permissions";
import type { AppConfig } from "../../shared/config/app-config";

interface StoredArtifactConsent {
  readonly approvedPackages: string[];
  readonly permissions: ArtifactPermissions;
}

type ConsentFileMap = Record<string, StoredArtifactConsent>;

export class JsonConsentStore implements ConsentStore {
  private readonly filePath: string;

  constructor(config: AppConfig) {
    this.filePath = config.consentStateFile;
  }

  async getApprovedPackages(id: ArtifactId): Promise<readonly string[]> {
    const state = await this.readAll();
    return state[id]?.approvedPackages ?? [];
  }

  async recordApprovedPackages(id: ArtifactId, names: readonly string[]): Promise<void> {
    const state = await this.readAll();
    const existing = state[id] ?? {
      approvedPackages: [],
      permissions: { ...DEFAULT_ARTIFACT_PERMISSIONS },
    };
    const merged = [...new Set([...existing.approvedPackages, ...names])];
    state[id] = { approvedPackages: merged, permissions: existing.permissions };
    await this.writeAll(state);
  }

  async getPermissions(id: ArtifactId): Promise<ArtifactPermissions> {
    const state = await this.readAll();
    return state[id]?.permissions ?? { ...DEFAULT_ARTIFACT_PERMISSIONS };
  }

  async setPermissions(id: ArtifactId, permissions: ArtifactPermissions): Promise<void> {
    const state = await this.readAll();
    const existing = state[id] ?? {
      approvedPackages: [],
      permissions: { ...DEFAULT_ARTIFACT_PERMISSIONS },
    };
    state[id] = { approvedPackages: existing.approvedPackages, permissions };
    await this.writeAll(state);
  }

  async resetAll(): Promise<void> {
    rmSync(this.filePath, { force: true });
  }

  private async readAll(): Promise<ConsentFileMap> {
    if (!existsSync(this.filePath)) return {};
    try {
      return (await Bun.file(this.filePath).json()) as ConsentFileMap;
    } catch {
      return {};
    }
  }

  private async writeAll(state: ConsentFileMap): Promise<void> {
    mkdirSync(dirname(this.filePath), { recursive: true });
    await Bun.write(this.filePath, JSON.stringify(state, null, 2));
  }
}
