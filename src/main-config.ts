import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { type AppConfig, createAppConfig } from "./shared/config/app-config";

declare const EMBEDDED_ERROR_VIEW_JS: string | undefined;

export interface ResolvedRuntime {
  readonly config: AppConfig;
  readonly runtimeEntry: string;
  readonly devScriptEntry?: string;
}

export function resolveRuntimeEnvironment(appVersion: string, mainDir: string): ResolvedRuntime {
  const localAppData = process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local");
  const isDevBun =
    process.execPath.toLowerCase().endsWith("bun.exe") ||
    process.execPath.toLowerCase().endsWith("/bun");
  const repoRoot = isDevBun ? resolve(mainDir, "..") : dirname(process.execPath);
  const devPackDir = join(repoRoot, "packs", "claude");
  const devRuntimeEntry = join(repoRoot, "src", "runtime", "mount.ts");

  const packOverride =
    process.env.OA_PACK_DIR ?? (isDevBun && existsSync(devPackDir) ? devPackDir : undefined);
  const dataOverride = process.env.OA_DATA_DIR;

  const config = createAppConfig({
    appVersion,
    localAppDataDir: localAppData,
    exePath: process.execPath,
    packDirOverride: packOverride,
    dataDirOverride: dataOverride,
  });

  const runtimeEntry = existsSync(config.hostRuntimePath)
    ? config.hostRuntimePath
    : devRuntimeEntry;

  return {
    config,
    runtimeEntry,
    devScriptEntry: isDevBun ? join(repoRoot, "src", "main.ts") : undefined,
  };
}

export async function loadErrorRuntimeJs(config: AppConfig): Promise<string> {
  if (typeof EMBEDDED_ERROR_VIEW_JS === "string" && EMBEDDED_ERROR_VIEW_JS.length > 0) {
    return EMBEDDED_ERROR_VIEW_JS;
  }
  if (existsSync(config.hostErrorViewPath)) {
    return Bun.file(config.hostErrorViewPath).text();
  }
  return "";
}
