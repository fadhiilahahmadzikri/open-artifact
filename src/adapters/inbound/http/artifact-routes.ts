import { existsSync } from "node:fs";
import type { ConsentStore, SettingsStore } from "../../../application/ports/ports";
import type { ArtifactId } from "../../../domain/artifact/artifact";
import { buildArtifactCsp } from "../../../domain/policy/artifact-permissions";
import type { AppConfig } from "../../../shared/config/app-config";
import {
  CONTROL_HOST_NAME,
  CONTROL_ROUTES,
  HTTP_HEADERS,
  MIME_TYPES,
  PREVIEW_ROUTES,
  SSE_EVENTS,
  URL_SCHEME_HTTP,
} from "../../../shared/constants/http";
import { UI_MESSAGES } from "../../../shared/constants/messages";
import { buildArtifactErrorHtmlPage, buildArtifactHtmlPage } from "./artifact-html";
import type { PreviewStore, PublishedEntry } from "./preview-store";

export interface ArtifactRouteDeps {
  readonly config: AppConfig;
  readonly consentStore: ConsentStore;
  readonly settingsStore: SettingsStore;
  readonly store: PreviewStore;
  readonly errorRuntimeJs: string;
  readonly onClientActivity: () => void;
}

export class ArtifactRouteHandler {
  private readonly deps: ArtifactRouteDeps;
  private tailwindCache: string | null = null;
  private compatCssCache: string | null = null;

  constructor(deps: ArtifactRouteDeps) {
    this.deps = deps;
  }

  async handle(req: Request, entry: PublishedEntry, port: number): Promise<Response> {
    if (req.method !== "GET") {
      return new Response("Method not allowed.", { status: 405 });
    }
    const pathname = new URL(req.url).pathname;

    if (pathname === PREVIEW_ROUTES.EVENTS) {
      return this.openSseStream(entry.artifact.id);
    }
    if (pathname === PREVIEW_ROUTES.TAILWIND_JS) {
      return new Response(await this.readTailwindJs(), {
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.JS },
      });
    }
    if (pathname === PREVIEW_ROUTES.COMPAT_CSS) {
      return new Response(await this.readCompatCss(), {
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.CSS },
      });
    }
    if (pathname === PREVIEW_ROUTES.ERROR_VIEW_JS) {
      return new Response(this.deps.errorRuntimeJs, {
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.JS },
      });
    }
    if (pathname === PREVIEW_ROUTES.APP_JS && entry.kind === "bundle" && entry.bundle) {
      return new Response(entry.bundle.js, {
        headers: {
          [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.JS,
          [HTTP_HEADERS.CACHE_CONTROL]: HTTP_HEADERS.NO_STORE,
        },
      });
    }
    if (pathname === PREVIEW_ROUTES.APP_CSS && entry.kind === "bundle" && entry.bundle) {
      return new Response(entry.bundle.css, {
        headers: {
          [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.CSS,
          [HTTP_HEADERS.CACHE_CONTROL]: HTTP_HEADERS.NO_STORE,
        },
      });
    }
    if (pathname === PREVIEW_ROUTES.INDEX) {
      return this.serveIndex(entry, port);
    }
    if (pathname === "/favicon.ico") {
      return new Response(null, { status: 204 });
    }
    return new Response("Not found.", { status: 404 });
  }

  private async serveIndex(entry: PublishedEntry, port: number): Promise<Response> {
    const permissions = await this.deps.consentStore.getPermissions(entry.artifact.id);
    const theme = await this.deps.settingsStore.getTheme();
    const permissionsUrl = `${URL_SCHEME_HTTP}${CONTROL_HOST_NAME}:${port}${CONTROL_ROUTES.PERMISSIONS}?id=${encodeURIComponent(entry.artifact.id)}`;
    const meta = {
      artifactId: entry.artifact.id,
      fileName: entry.artifact.fileName,
      theme,
      allowNetwork: permissions.allowNetwork,
      allowEval: permissions.allowEval,
      isExported: false,
      localAiUnavailableMessage: UI_MESSAGES.LOCAL_AI_UNAVAILABLE,
      copyForAiHeader: UI_MESSAGES.COPY_FOR_AI_PROMPT_HEADER,
      sharedStorageNotice: UI_MESSAGES.SHARED_STORAGE_LOCAL_NOTICE,
      exportReminderBanner: UI_MESSAGES.EXPORT_REMINDER_BANNER,
      emptyRenderHint: UI_MESSAGES.EMPTY_RENDER_HINT,
      ambiguousExportTitle: UI_MESSAGES.AMBIGUOUS_EXPORT_TITLE,
      ambiguousExportHint: UI_MESSAGES.AMBIGUOUS_EXPORT_HINT,
      permissionsUrl,
      eventsRoute: PREVIEW_ROUTES.EVENTS,
      ...(entry.kind === "error" ? { initialBuildErrors: entry.errorMessages ?? [] } : {}),
    };
    const html =
      entry.kind === "bundle" && entry.bundle
        ? buildArtifactHtmlPage(meta, entry.bundle.css.length > 0)
        : buildArtifactErrorHtmlPage(meta);

    return new Response(html, {
      headers: {
        [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.HTML,
        [HTTP_HEADERS.CSP]: buildArtifactCsp(permissions),
        [HTTP_HEADERS.CACHE_CONTROL]: HTTP_HEADERS.NO_STORE,
      },
    });
  }

  private openSseStream(id: ArtifactId): Response {
    let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        streamController = controller;
        this.deps.store.addSseClient(id, controller);
        controller.enqueue(
          new TextEncoder().encode(`event: ${SSE_EVENTS.CONNECTED}\ndata: ok\n\n`),
        );
        this.deps.onClientActivity();
      },
      cancel: () => {
        if (streamController) {
          this.deps.store.removeSseClient(id, streamController);
          this.deps.onClientActivity();
        }
      },
    });
    return new Response(stream, {
      headers: {
        [HTTP_HEADERS.CONTENT_TYPE]: MIME_TYPES.SSE,
        [HTTP_HEADERS.CACHE_CONTROL]: HTTP_HEADERS.NO_STORE,
      },
    });
  }

  private async readTailwindJs(): Promise<string> {
    if (this.tailwindCache !== null) return this.tailwindCache;
    if (!existsSync(this.deps.config.tailwindBrowserPath)) return "";
    this.tailwindCache = await Bun.file(this.deps.config.tailwindBrowserPath).text();
    return this.tailwindCache;
  }

  private async readCompatCss(): Promise<string> {
    if (this.compatCssCache !== null) return this.compatCssCache;
    if (!existsSync(this.deps.config.compatCssPath)) return "";
    this.compatCssCache = await Bun.file(this.deps.config.compatCssPath).text();
    return this.compatCssCache;
  }
}
