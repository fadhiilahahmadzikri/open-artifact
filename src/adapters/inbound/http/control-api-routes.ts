import type {
  DaemonExportPayload,
  DaemonExportResult,
  DaemonOpenPayload,
  DaemonOpenResult,
} from "../../../application/ports/ports";
import { CONTROL_ROUTES, HTTP_HEADERS } from "../../../shared/constants/http";
import type { PreviewStore } from "./preview-store";

export interface ControlApiHandlers {
  readonly onOpenRequest?: (body: DaemonOpenPayload) => Promise<DaemonOpenResult>;
  readonly onExportRequest?: (body: DaemonExportPayload) => Promise<DaemonExportResult>;
  readonly onStopRequest?: () => Promise<void>;
}

export interface ControlApiDeps {
  readonly store: PreviewStore;
  readonly controlToken: string;
  readonly controlApi?: ControlApiHandlers;
  readonly onStopFallback: () => Promise<void>;
}

export async function handleControlApiRequest(
  req: Request,
  pathname: string,
  port: number,
  deps: ControlApiDeps,
): Promise<Response> {
  const authHeader = req.headers.get(HTTP_HEADERS.AUTHORIZATION) ?? "";
  const expected = `${HTTP_HEADERS.BEARER_PREFIX}${deps.controlToken}`;
  if (authHeader !== expected) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  if (pathname === CONTROL_ROUTES.API_STATUS && req.method === "GET") {
    return Response.json({
      ok: true,
      pid: process.pid,
      port,
      activeTabs: deps.store.getActiveTabCount(),
      artifacts: [...deps.store.artifacts.keys()],
    });
  }

  if (pathname === CONTROL_ROUTES.API_OPEN && req.method === "POST") {
    if (!deps.controlApi?.onOpenRequest) {
      return Response.json({ ok: false, error: "Open handler not configured." }, { status: 501 });
    }
    const body = (await req.json().catch(() => null)) as Partial<DaemonOpenPayload> | null;
    if (!body?.filePath) {
      return Response.json({ ok: false, error: "Missing filePath." }, { status: 400 });
    }
    return Response.json(
      await deps.controlApi.onOpenRequest({
        filePath: body.filePath,
        appWindow: Boolean(body.appWindow),
        watch: body.watch !== false,
        openBrowser: body.openBrowser !== false,
        fromShell: Boolean(body.fromShell),
      }),
    );
  }

  if (pathname === CONTROL_ROUTES.API_EXPORT && req.method === "POST") {
    if (!deps.controlApi?.onExportRequest) {
      return Response.json({ ok: false, error: "Export handler not configured." }, { status: 501 });
    }
    const body = (await req.json().catch(() => null)) as Partial<DaemonExportPayload> | null;
    if (!body?.filePath) {
      return Response.json({ ok: false, error: "Missing filePath." }, { status: 400 });
    }
    return Response.json(
      await deps.controlApi.onExportRequest({
        filePath: body.filePath,
        outputPath: body.outputPath,
        fromShell: Boolean(body.fromShell),
      }),
    );
  }

  if (pathname === CONTROL_ROUTES.API_STOP && req.method === "POST") {
    const stopFn = deps.controlApi?.onStopRequest;
    setTimeout(() => {
      if (stopFn) void stopFn();
      else void deps.onStopFallback();
    }, 25);
    return Response.json({ ok: true });
  }

  return Response.json({ ok: false, error: "Not found." }, { status: 404 });
}
