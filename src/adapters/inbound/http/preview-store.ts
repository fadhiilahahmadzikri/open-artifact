import type { BuildFailure, Bundle } from "../../../application/ports/ports";
import type { Artifact, ArtifactId } from "../../../domain/artifact/artifact";
import type { ConsentDecision, PackageCandidate } from "../../../domain/dependency/dependency";
import {
  type ArtifactPermissions,
  DEFAULT_ARTIFACT_PERMISSIONS,
} from "../../../domain/policy/artifact-permissions";
import { SSE_EVENTS } from "../../../shared/constants/http";

export interface PublishedEntry {
  readonly artifact: Artifact;
  readonly kind: "bundle" | "error";
  readonly bundle?: Bundle;
  readonly errorMessages?: readonly string[];
  readonly permissions: ArtifactPermissions;
}

export interface ConsentPromptRecord {
  readonly requestId: string;
  readonly csrfToken: string;
  readonly artifact: Artifact;
  readonly candidates: readonly PackageCandidate[];
  readonly resolve: (decision: ConsentDecision) => void;
  readonly decisionPromise: Promise<ConsentDecision>;
  settled: boolean;
}

export interface ShellErrorRecord {
  readonly title: string;
  readonly message: string;
  readonly details: readonly string[];
}

export type SettlementOutcome =
  { readonly ok: true; readonly url: URL } | { readonly ok: false; readonly error: string };

export class PreviewStore {
  readonly artifacts = new Map<ArtifactId, PublishedEntry>();
  readonly consentPrompts = new Map<string, ConsentPromptRecord>();
  readonly shellErrors = new Map<string, ShellErrorRecord>();
  private readonly sseClients = new Map<
    ArtifactId,
    Set<ReadableStreamDefaultController<Uint8Array>>
  >();
  private readonly permissionTokens = new Map<ArtifactId, string>();
  private readonly pendingSettlements = new Map<
    ArtifactId,
    ((outcome: SettlementOutcome) => void)[]
  >();

  getActiveTabCount(): number {
    let total = 0;
    for (const set of this.sseClients.values()) {
      total += set.size;
    }
    return total;
  }

  setPublished(artifact: Artifact, bundle: Bundle, permissions: ArtifactPermissions): void {
    this.artifacts.set(artifact.id, { artifact, kind: "bundle", bundle, permissions });
  }

  setBuildError(artifact: Artifact, failure: BuildFailure): void {
    const existingPerms =
      this.artifacts.get(artifact.id)?.permissions ?? DEFAULT_ARTIFACT_PERMISSIONS;
    this.artifacts.set(artifact.id, {
      artifact,
      kind: "error",
      errorMessages: failure.messages,
      permissions: existingPerms,
    });
  }

  notifySettlement(id: ArtifactId, outcome: SettlementOutcome): void {
    const waiters = this.pendingSettlements.get(id);
    if (!waiters || waiters.length === 0) return;
    this.pendingSettlements.delete(id);
    for (const resolve of waiters) {
      resolve(outcome);
    }
  }

  waitForSettlement(id: ArtifactId, timeoutMs: number): Promise<SettlementOutcome> {
    return new Promise((resolve) => {
      const list = this.pendingSettlements.get(id) ?? [];
      const timer = setTimeout(() => {
        resolve({ ok: false, error: "Timed out waiting for package installation." });
      }, timeoutMs);
      list.push((outcome) => {
        clearTimeout(timer);
        resolve(outcome);
      });
      this.pendingSettlements.set(id, list);
    });
  }

  createConsentPrompt(
    artifact: Artifact,
    candidates: readonly PackageCandidate[],
  ): ConsentPromptRecord {
    const requestId = crypto.randomUUID();
    const csrfToken = crypto.randomUUID();
    let resolveDecision: (decision: ConsentDecision) => void = () => {};
    const decisionPromise = new Promise<ConsentDecision>((resolve) => {
      resolveDecision = resolve;
    });
    const record: ConsentPromptRecord = {
      requestId,
      csrfToken,
      artifact,
      candidates,
      settled: false,
      decisionPromise,
      resolve: (decision: ConsentDecision) => {
        if (!record.settled) {
          record.settled = true;
          resolveDecision(decision);
        }
      },
    };
    this.consentPrompts.set(requestId, record);
    return record;
  }

  getOrCreatePermissionToken(id: ArtifactId): string {
    const existing = this.permissionTokens.get(id);
    if (existing) return existing;
    const token = crypto.randomUUID();
    this.permissionTokens.set(id, token);
    return token;
  }

  getPermissionToken(id: ArtifactId): string | undefined {
    return this.permissionTokens.get(id);
  }

  addSseClient(id: ArtifactId, controller: ReadableStreamDefaultController<Uint8Array>): void {
    let set = this.sseClients.get(id);
    if (!set) {
      set = new Set();
      this.sseClients.set(id, set);
    }
    set.add(controller);
  }

  removeSseClient(id: ArtifactId, controller: ReadableStreamDefaultController<Uint8Array>): void {
    this.sseClients.get(id)?.delete(controller);
  }

  broadcastReload(id: ArtifactId): void {
    const entry = this.artifacts.get(id);
    const eventName = entry?.kind === "error" ? SSE_EVENTS.BUILD_ERROR : SSE_EVENTS.RELOAD;
    const payload = new TextEncoder().encode(`event: ${eventName}\ndata: ${Date.now()}\n\n`);
    const clients = this.sseClients.get(id);
    if (!clients) return;
    for (const controller of clients) {
      try {
        controller.enqueue(payload);
      } catch {
        clients.delete(controller);
      }
    }
  }

  closeAllSse(): void {
    for (const controllers of this.sseClients.values()) {
      for (const controller of controllers) {
        try {
          controller.close();
        } catch {
          // Ignore closed streams during shutdown.
        }
      }
    }
    this.sseClients.clear();
  }
}
