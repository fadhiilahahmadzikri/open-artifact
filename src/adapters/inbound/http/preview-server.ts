import type { Server } from "bun";
import type {
  BuildFailure,
  Bundle,
  ConsentPromptHost,
  ConsentStore,
  PreviewHost,
  SettingsStore,
  ThemeMode,
} from "../../../application/ports/ports";
import type { Artifact, ArtifactId } from "../../../domain/artifact/artifact";
import type { PackageCandidate } from "../../../domain/dependency/dependency";
import type { ArtifactPermissions } from "../../../domain/policy/artifact-permissions";
import type { AppConfig } from "../../../shared/config/app-config";
import {
  ARTIFACT_HOST_PREFIX,
  CONTROL_HOST_NAME,
  CONTROL_ROUTES,
  HTTP_HEADERS,
  LOCALHOST_DOMAIN,
  LOOPBACK_HOST,
  URL_SCHEME_HTTP,
} from "../../../shared/constants/http";
import type { Logger } from "../../../shared/logger";
import { ArtifactRouteHandler } from "./artifact-routes";
import { type ControlApiHandlers, ControlRouteHandler } from "./control-routes";
import { PreviewStore } from "./preview-store";

export interface PreviewServerOptions {
  readonly config: AppConfig;
  readonly consentStore: ConsentStore;
  readonly settingsStore?: SettingsStore;
  readonly controlToken: string;
  readonly errorRuntimeJs: string;
  readonly waitOnConsentSettlement?: boolean;
  readonly onPermissionsUpdated?: (
    id: ArtifactId,
    permissions: ArtifactPermissions,
  ) => Promise<void>;
  readonly controlApi?: ControlApiHandlers;
  readonly onIdle?: () => void;
  readonly logger: Logger;
}

export class PreviewServer implements PreviewHost, ConsentPromptHost {
  private readonly options: PreviewServerOptions;
  private readonly store = new PreviewStore();
  private readonly artifactRoutes: ArtifactRouteHandler;
  private readonly controlRoutes: ControlRouteHandler;
  private server: Server<unknown> | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: PreviewServerOptions) {
    this.options = options;
    let fallbackTheme: ThemeMode = "system";
    const settingsStore: SettingsStore = options.settingsStore ?? {
      getTheme: async () => fallbackTheme,
      setTheme: async (next) => {
        fallbackTheme = next;
      },
    };
    this.artifactRoutes = new ArtifactRouteHandler({
      config: options.config,
      consentStore: options.consentStore,
      settingsStore,
      store: this.store,
      errorRuntimeJs: options.errorRuntimeJs,
      onClientActivity: () => this.resetIdleTimer(),
    });
    this.controlRoutes = new ControlRouteHandler({
      store: this.store,
      consentStore: options.consentStore,
      settingsStore,
      controlToken: options.controlToken,
      hasSettlementWaiter: Boolean(options.waitOnConsentSettlement),
      onPermissionsUpdated: options.onPermissionsUpdated,
      controlApi: options.controlApi,
      onStopFallback: () => this.stop(),
    });
  }

  async start(): Promise<void> {
    if (this.server) return;
    this.server = Bun.serve({
      hostname: LOOPBACK_HOST,
      port: 0,
      idleTimeout: 0,
      fetch: (req) => this.handleRequest(req),
    });
    this.resetIdleTimer();
  }

  async stop(): Promise<void> {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    this.store.closeAllSse();
    if (this.server) {
      this.server.stop(true);
      this.server = null;
    }
  }

  getPort(): number {
    return this.server?.port ?? 0;
  }

  getHostname(): string {
    return LOOPBACK_HOST;
  }

  getActiveTabCount(): number {
    return this.store.getActiveTabCount();
  }

  getArtifactUrl(id: ArtifactId): URL {
    return new URL(
      `${URL_SCHEME_HTTP}${ARTIFACT_HOST_PREFIX}${id}.${LOCALHOST_DOMAIN}:${this.getPort()}/`,
    );
  }

  getControlUrl(pathWithQuery: string): URL {
    return new URL(`${URL_SCHEME_HTTP}${CONTROL_HOST_NAME}:${this.getPort()}${pathWithQuery}`);
  }

  async publish(
    artifact: Artifact,
    bundle: Bundle,
    permissions: ArtifactPermissions,
  ): Promise<URL> {
    await this.start();
    this.store.setPublished(artifact, bundle, permissions);
    const url = this.getArtifactUrl(artifact.id);
    this.store.notifySettlement(artifact.id, { ok: true, url });
    this.resetIdleTimer();
    return url;
  }

  async publishBuildError(artifact: Artifact, failure: BuildFailure): Promise<URL> {
    await this.start();
    this.store.setBuildError(artifact, failure);
    const url = this.getArtifactUrl(artifact.id);
    this.store.notifySettlement(artifact.id, { ok: true, url });
    this.resetIdleTimer();
    return url;
  }

  async publishShellError(
    title: string,
    message: string,
    details: readonly string[] = [],
  ): Promise<URL> {
    await this.start();
    const errId = crypto.randomUUID();
    this.store.shellErrors.set(errId, { title, message, details });
    this.resetIdleTimer();
    return this.getControlUrl(`${CONTROL_ROUTES.ERROR}?id=${encodeURIComponent(errId)}`);
  }

  notifyConsentPipelineError(id: ArtifactId, error: string): void {
    this.store.notifySettlement(id, { ok: false, error });
  }

  reload(id: ArtifactId): void {
    this.store.broadcastReload(id);
  }

  createConsentPrompt(artifact: Artifact, candidates: readonly PackageCandidate[]) {
    return this.store.createConsentPrompt(artifact, candidates);
  }

  private async handleRequest(req: Request): Promise<Response> {
    const port = this.getPort();
    const hostHeader = (req.headers.get(HTTP_HEADERS.HOST) ?? "").toLowerCase();
    const expectedControlHost = `${CONTROL_HOST_NAME}:${port}`;

    if (hostHeader === expectedControlHost) {
      return this.controlRoutes.handle(req, port);
    }

    const artifactSuffix = `.${LOCALHOST_DOMAIN}:${port}`;
    if (hostHeader.startsWith(ARTIFACT_HOST_PREFIX) && hostHeader.endsWith(artifactSuffix)) {
      const id = hostHeader.slice(
        ARTIFACT_HOST_PREFIX.length,
        hostHeader.length - artifactSuffix.length,
      ) as ArtifactId;
      const entry = this.store.artifacts.get(id);
      if (!entry) return new Response("Artifact not published.", { status: 404 });
      return this.artifactRoutes.handle(req, entry, port);
    }

    // SECURITY: reject unexpected Host headers to block DNS rebinding attacks.
    return new Response("Forbidden host.", { status: 403 });
  }

  private resetIdleTimer(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.getActiveTabCount() > 0 || !this.options.onIdle) return;
    this.idleTimer = setTimeout(() => {
      if (this.getActiveTabCount() === 0) {
        this.options.logger.info("Daemon idle timeout reached, stopping server.");
        this.options.onIdle?.();
      }
    }, this.options.config.daemonIdleTimeoutMs);
  }
}
