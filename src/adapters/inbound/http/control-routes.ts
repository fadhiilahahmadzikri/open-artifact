import type { ConsentStore, SettingsStore, ThemeMode } from "../../../application/ports/ports";
import type { ArtifactId } from "../../../domain/artifact/artifact";
import type { ConsentDecision } from "../../../domain/dependency/dependency";
import type { ArtifactPermissions } from "../../../domain/policy/artifact-permissions";
import {
  ARTIFACT_HOST_PREFIX,
  CONSENT_WAIT_TIMEOUT_MS,
  CONTROL_HOST_NAME,
  CONTROL_ROUTES,
  HTTP_HEADERS,
  LOCALHOST_DOMAIN,
  MIME_TYPES,
  URL_SCHEME_HTTP,
} from "../../../shared/constants/http";
import { UI_MESSAGES } from "../../../shared/constants/messages";
import { CSP_CONTROL_DIRECTIVES } from "../../../shared/constants/security";
import { type ControlApiHandlers, handleControlApiRequest } from "./control-api-routes";
import { CONTROL_PAGE_CSS, CONTROL_PAGE_JS } from "./control-assets";
import { buildConsentPage, buildPermissionsPage, buildShellErrorPage } from "./control-html";
import type { PreviewStore } from "./preview-store";

export type { ControlApiHandlers };

export interface ControlRouteDeps {
  readonly store: PreviewStore;
  readonly consentStore: ConsentStore;
  readonly settingsStore: SettingsStore;
  readonly controlToken: string;
  readonly hasSettlementWaiter: boolean;
  readonly onPermissionsUpdated?: (
    id: ArtifactId,
    permissions: ArtifactPermissions,
  ) => Promise<void>;
  readonly controlApi?: ControlApiHandlers;
  readonly onStopFallback: () => Promise<void>;
}

export class ControlRouteHandler {
  private readonly deps: ControlRouteDeps;

  constructor(deps: ControlRouteDeps) {
    this.deps = deps;
  }

  async handle(req: Request, port: number): Promise<Response> {
    const url = new URL(req.url);
    const controlCsp = CSP_CONTROL_DIRECTIVES.join("; ");
    const expectedOrigin = `${URL_SCHEME_HTTP}${CONTROL_HOST_NAME}:${port}`;

    if (url.pathname === CONTROL_ROUTES.CONTROL_CSS && req.method === "GET") {
      return new Response(CONTROL_PAGE_CSS, {
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.CSS },
      });
    }
    if (url.pathname === CONTROL_ROUTES.CONTROL_JS && req.method === "GET") {
      return new Response(CONTROL_PAGE_JS, {
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.JS },
      });
    }
    if (url.pathname === CONTROL_ROUTES.CONSENT && req.method === "GET") {
      const requestId = url.searchParams.get("requestId") ?? "";
      const prompt = this.deps.store.consentPrompts.get(requestId);
      const html = buildConsentPage({
        requestId,
        csrfToken: prompt?.csrfToken ?? "",
        fileName: prompt?.artifact.fileName ?? "unknown",
        candidates: prompt?.candidates ?? [],
        theme: await this.deps.settingsStore.getTheme(),
      });
      return new Response(html, {
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.HTML, [HTTP_HEADERS.CSP]: controlCsp },
      });
    }
    if (url.pathname === CONTROL_ROUTES.CONSENT_DECIDE && req.method === "POST") {
      return this.handleConsentDecide(req, port, expectedOrigin);
    }
    if (url.pathname === CONTROL_ROUTES.PERMISSIONS && req.method === "GET") {
      return this.handlePermissionsPage(url, port, controlCsp);
    }
    if (url.pathname === CONTROL_ROUTES.PERMISSIONS_UPDATE && req.method === "POST") {
      return this.handlePermissionsUpdate(req, expectedOrigin);
    }
    if (url.pathname === CONTROL_ROUTES.ERROR && req.method === "GET") {
      const id = url.searchParams.get("id") ?? "";
      const errRecord = this.deps.store.shellErrors.get(id) ?? {
        title: UI_MESSAGES.SHELL_ERROR_TITLE,
        message: "Unknown error.",
        details: [],
      };
      return new Response(
        buildShellErrorPage({ ...errRecord, theme: await this.deps.settingsStore.getTheme() }),
        {
          headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.HTML, [HTTP_HEADERS.CSP]: controlCsp },
        },
      );
    }
    if (url.pathname === "/favicon.ico" && req.method === "GET") {
      return new Response(null, { status: 204 });
    }
    if (url.pathname.startsWith("/api/")) {
      return handleControlApiRequest(req, url.pathname, port, {
        store: this.deps.store,
        controlToken: this.deps.controlToken,
        controlApi: this.deps.controlApi,
        onStopFallback: this.deps.onStopFallback,
      });
    }
    return new Response("Not found.", { status: 404 });
  }

  private async handleConsentDecide(
    req: Request,
    port: number,
    expectedOrigin: string,
  ): Promise<Response> {
    if (req.headers.get(HTTP_HEADERS.ORIGIN) !== expectedOrigin) {
      return Response.json({ ok: false, error: "Invalid origin." }, { status: 403 });
    }
    const body = (await req.json().catch(() => null)) as {
      readonly requestId?: string;
      readonly token?: string;
      readonly decision?: ConsentDecision;
    } | null;
    const prompt = body?.requestId ? this.deps.store.consentPrompts.get(body.requestId) : undefined;
    if (!prompt || body?.token !== prompt.csrfToken) {
      return Response.json({ ok: false, error: "Invalid consent token." }, { status: 403 });
    }
    if (body.decision === "denied") {
      prompt.resolve("denied");
      const missingList = prompt.candidates.map((c) => `${c.name}@${c.version}`).join(", ");
      return Response.json({
        ok: true,
        message: `${UI_MESSAGES.CONSENT_REFUSED_STATE} Missing: ${missingList}`,
      });
    }
    if (body.decision === "approved") {
      const waitPromise = this.deps.hasSettlementWaiter
        ? this.deps.store.waitForSettlement(prompt.artifact.id, CONSENT_WAIT_TIMEOUT_MS)
        : null;
      prompt.resolve("approved");
      if (waitPromise) {
        const settled = await waitPromise;
        if (!settled.ok) {
          return Response.json({ ok: false, error: settled.error }, { status: 500 });
        }
        return Response.json({ ok: true, redirectUrl: settled.url.toString() });
      }
      return Response.json({
        ok: true,
        redirectUrl: `${URL_SCHEME_HTTP}${ARTIFACT_HOST_PREFIX}${prompt.artifact.id}.${LOCALHOST_DOMAIN}:${port}/`,
      });
    }
    return Response.json({ ok: false, error: "Invalid decision." }, { status: 400 });
  }

  private async handlePermissionsPage(
    url: URL,
    port: number,
    controlCsp: string,
  ): Promise<Response> {
    const id = (url.searchParams.get("id") ?? "") as ArtifactId;
    const entry = this.deps.store.artifacts.get(id);
    if (!entry) return new Response("Artifact not found.", { status: 404 });
    const csrfToken = this.deps.store.getOrCreatePermissionToken(id);
    const permissions = await this.deps.consentStore.getPermissions(id);
    const theme = await this.deps.settingsStore.getTheme();
    const artifactUrl = `${URL_SCHEME_HTTP}${ARTIFACT_HOST_PREFIX}${id}.${LOCALHOST_DOMAIN}:${port}/`;
    const html = buildPermissionsPage({
      artifactId: id,
      fileName: entry.artifact.fileName,
      csrfToken,
      permissions,
      theme,
      artifactUrl,
    });
    return new Response(html, {
      headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.HTML, [HTTP_HEADERS.CSP]: controlCsp },
    });
  }

  private async handlePermissionsUpdate(req: Request, expectedOrigin: string): Promise<Response> {
    if (req.headers.get(HTTP_HEADERS.ORIGIN) !== expectedOrigin) {
      return Response.json({ ok: false, error: "Invalid origin." }, { status: 403 });
    }
    const body = (await req.json().catch(() => null)) as {
      readonly artifactId?: ArtifactId;
      readonly token?: string;
      readonly theme?: ThemeMode;
      readonly allowNetwork?: boolean;
      readonly allowEval?: boolean;
    } | null;
    const id = body?.artifactId;
    if (!id || body.token !== this.deps.store.getPermissionToken(id)) {
      return Response.json({ ok: false, error: "Invalid permissions token." }, { status: 403 });
    }
    if (
      body.theme !== undefined &&
      body.theme !== "system" &&
      body.theme !== "light" &&
      body.theme !== "dark"
    ) {
      return Response.json({ ok: false, error: "Invalid theme mode." }, { status: 400 });
    }
    if (body.theme !== undefined) {
      await this.deps.settingsStore.setTheme(body.theme);
    }
    const updated: ArtifactPermissions = {
      allowNetwork: Boolean(body.allowNetwork),
      allowEval: Boolean(body.allowEval),
    };
    if (this.deps.onPermissionsUpdated) {
      await this.deps.onPermissionsUpdated(id, updated);
    } else {
      await this.deps.consentStore.setPermissions(id, updated);
      this.deps.store.broadcastReload(id);
    }
    return Response.json({ ok: true });
  }
}
