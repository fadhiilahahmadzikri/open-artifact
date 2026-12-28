import type {
  DaemonControl,
  DaemonExportPayload,
  DaemonExportResult,
  DaemonOpenPayload,
  DaemonOpenResult,
  DaemonStatusInfo,
} from "../../../application/ports/ports";
import type { AppConfig } from "../../../shared/config/app-config";
import { CLI_COMMANDS } from "../../../shared/constants/cli";
import {
  CONTROL_HOST_NAME,
  CONTROL_ROUTES,
  DAEMON_POLL_INTERVAL_MS,
  DAEMON_STARTUP_TIMEOUT_MS,
  HTTP_HEADERS,
  URL_SCHEME_HTTP,
} from "../../../shared/constants/http";
import { type DaemonState, DaemonStateStore } from "./daemon-state-store";

export class DaemonClient implements DaemonControl {
  private readonly stateStore: DaemonStateStore;
  private readonly spawnArgs: readonly string[];

  constructor(config: AppConfig, scriptEntryPath?: string) {
    this.stateStore = new DaemonStateStore(config);
    const isBunRuntime =
      process.execPath.toLowerCase().endsWith("bun.exe") ||
      process.execPath.toLowerCase().endsWith("/bun");
    this.spawnArgs =
      isBunRuntime && scriptEntryPath
        ? [process.execPath, "run", scriptEntryPath, CLI_COMMANDS.INTERNAL_DAEMON]
        : [process.execPath, CLI_COMMANDS.INTERNAL_DAEMON];
  }

  async status(): Promise<DaemonStatusInfo> {
    const state = await this.stateStore.read();
    if (!state) {
      return { running: false, pid: null, port: null, activeTabs: 0 };
    }
    try {
      const res = await fetch(this.controlUrl(state.port, CONTROL_ROUTES.API_STATUS), {
        headers: {
          [HTTP_HEADERS.AUTHORIZATION]: `${HTTP_HEADERS.BEARER_PREFIX}${state.token}`,
        },
      });
      if (!res.ok) {
        return { running: false, pid: null, port: null, activeTabs: 0 };
      }
      const data = (await res.json()) as { readonly activeTabs?: number };
      return {
        running: true,
        pid: state.pid,
        port: state.port,
        activeTabs: data.activeTabs ?? 0,
      };
    } catch {
      this.stateStore.remove();
      return { running: false, pid: null, port: null, activeTabs: 0 };
    }
  }

  async ensureRunning(): Promise<DaemonState | null> {
    const current = await this.stateStore.read();
    if (current) {
      const probe = await this.status();
      if (probe.running) return current;
    }

    this.stateStore.remove();
    const proc = Bun.spawn([...this.spawnArgs], {
      detached: true,
      stdio: ["ignore", "ignore", "ignore"],
      windowsHide: true,
      env: process.env,
    });
    proc.unref();

    const deadline = Date.now() + DAEMON_STARTUP_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const next = await this.stateStore.read();
      if (next) {
        try {
          const res = await fetch(this.controlUrl(next.port, CONTROL_ROUTES.API_STATUS), {
            headers: {
              [HTTP_HEADERS.AUTHORIZATION]: `${HTTP_HEADERS.BEARER_PREFIX}${next.token}`,
            },
          });
          if (res.ok) return next;
        } catch {
          // Daemon still binding port.
        }
      }
      await Bun.sleep(DAEMON_POLL_INTERVAL_MS);
    }
    return null;
  }

  async openViaDaemon(payload: DaemonOpenPayload): Promise<DaemonOpenResult> {
    const state = await this.ensureRunning();
    if (!state) {
      return { ok: false, exitCode: 1, error: "Could not start OpenArtifact background daemon." };
    }
    const res = await fetch(this.controlUrl(state.port, CONTROL_ROUTES.API_OPEN), {
      method: "POST",
      headers: {
        [HTTP_HEADERS.CONTENT_TYPE]: "application/json",
        [HTTP_HEADERS.AUTHORIZATION]: `${HTTP_HEADERS.BEARER_PREFIX}${state.token}`,
      },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as DaemonOpenResult;
  }

  async exportViaDaemon(payload: DaemonExportPayload): Promise<DaemonExportResult> {
    const state = await this.ensureRunning();
    if (!state) {
      return { ok: false, exitCode: 1, error: "Could not start OpenArtifact background daemon." };
    }
    const res = await fetch(this.controlUrl(state.port, CONTROL_ROUTES.API_EXPORT), {
      method: "POST",
      headers: {
        [HTTP_HEADERS.CONTENT_TYPE]: "application/json",
        [HTTP_HEADERS.AUTHORIZATION]: `${HTTP_HEADERS.BEARER_PREFIX}${state.token}`,
      },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as DaemonExportResult;
  }

  async stop(): Promise<boolean> {
    const state = await this.stateStore.read();
    if (!state) return false;
    try {
      const res = await fetch(this.controlUrl(state.port, CONTROL_ROUTES.API_STOP), {
        method: "POST",
        headers: {
          [HTTP_HEADERS.AUTHORIZATION]: `${HTTP_HEADERS.BEARER_PREFIX}${state.token}`,
        },
      });
      if (res.ok) {
        for (let i = 0; i < 30; i++) {
          if (!(await this.stateStore.read())) return true;
          await Bun.sleep(50);
        }
        this.stateStore.remove();
        return true;
      }
    } catch {
      this.stateStore.remove();
      return false;
    }
    return false;
  }

  private controlUrl(port: number, route: string): string {
    return `${URL_SCHEME_HTTP}${CONTROL_HOST_NAME}:${port}${route}`;
  }
}
