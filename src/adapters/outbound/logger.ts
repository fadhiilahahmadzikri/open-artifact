import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Logger, LogLevel } from "../../shared/logger";

export class FileLogger implements Logger {
  private readonly logFilePath: string;

  constructor(logsDir: string) {
    mkdirSync(logsDir, { recursive: true });
    this.logFilePath = join(logsDir, "open-artifact.log");
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.write("debug", message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.write("info", message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.write("warn", message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.write("error", message, context);
  }

  private write(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    const line = JSON.stringify({
      ts: new Date().toISOString(),
      level,
      message,
      ...(context ? { context } : {}),
    });
    try {
      appendFileSync(this.logFilePath, `${line}\n`, "utf8");
    } catch {
      // Never crash the app if logging fails.
    }
  }
}
