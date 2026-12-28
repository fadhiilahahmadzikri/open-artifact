import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import type { AppConfig } from "../../../shared/config/app-config";

export interface DaemonState {
  readonly pid: number;
  readonly port: number;
  readonly token: string;
  readonly startedAt: string;
}

export class DaemonStateStore {
  private readonly filePath: string;

  constructor(config: AppConfig) {
    this.filePath = config.daemonStateFile;
  }

  async read(): Promise<DaemonState | null> {
    if (!existsSync(this.filePath)) return null;
    try {
      const data = (await Bun.file(this.filePath).json()) as Partial<DaemonState>;
      if (
        typeof data.pid === "number" &&
        typeof data.port === "number" &&
        typeof data.token === "string"
      ) {
        return {
          pid: data.pid,
          port: data.port,
          token: data.token,
          startedAt: typeof data.startedAt === "string" ? data.startedAt : "",
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  async write(state: DaemonState): Promise<void> {
    mkdirSync(dirname(this.filePath), { recursive: true });
    await Bun.write(this.filePath, JSON.stringify(state, null, 2));
  }

  remove(): void {
    rmSync(this.filePath, { force: true });
  }
}
