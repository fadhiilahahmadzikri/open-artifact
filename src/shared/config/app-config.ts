import { STAGE_DIR_NAME } from "../constants/artifact";
import { DAEMON_IDLE_TIMEOUT_MS } from "../constants/http";
import {
  APP_DATA_DIR_NAME,
  BUN_LOCK_FILE,
  CACHE_DIR_NAME,
  COMPAT_CSS_FILE,
  CONSENT_STATE_FILE,
  DAEMON_STATE_FILE,
  DEFAULT_PACK_NAME,
  HOST_DIR_NAME,
  HOST_ERROR_VIEW_FILE,
  HOST_RUNTIME_FILE,
  LOGS_DIR_NAME,
  NODE_MODULES_DIR_NAME,
  ON_DEMAND_CATALOG_FILE,
  PACKAGE_JSON_FILE,
  PACKS_DIR_NAME,
  PROGRAMS_DIR_NAME,
  SETTINGS_STATE_FILE,
  SHIMS_DIR_NAME,
  TAILWIND_BROWSER_BUNDLE_REL,
  WINDOWS_EXE_NAME,
} from "../constants/storage";

export const NPM_REGISTRY_BASE_URL = "https://registry.npmjs.org";

export interface AppConfig {
  readonly appVersion: string;
  readonly dataDir: string;
  readonly programsDir: string;
  readonly packDir: string;
  readonly packNodeModulesDir: string;
  readonly stageRootDir: string;
  readonly shimsDir: string;
  readonly hostRuntimePath: string;
  readonly hostErrorViewPath: string;
  readonly compatCssPath: string;
  readonly tailwindBrowserPath: string;
  readonly onDemandCatalogPath: string;
  readonly packageJsonPath: string;
  readonly bunLockPath: string;
  readonly cacheDir: string;
  readonly logsDir: string;
  readonly daemonStateFile: string;
  readonly consentStateFile: string;
  readonly settingsStateFile: string;
  readonly exePath: string;
  readonly npmRegistryBaseUrl: string;
  readonly daemonIdleTimeoutMs: number;
}

function joinSegments(...parts: readonly string[]): string {
  const sep = parts[0]?.includes("/") && !parts[0].includes("\\") ? "/" : "\\";
  const cleaned = parts.map((p, idx) =>
    idx === 0 ? p.replace(/[\\/]+$/, "") : p.replace(/^[\\/]+|[\\/]+$/g, ""),
  );
  return cleaned.filter((p) => p.length > 0).join(sep);
}

export interface ConfigInput {
  readonly appVersion: string;
  readonly localAppDataDir: string;
  readonly exePath: string;
  readonly packDirOverride?: string;
  readonly dataDirOverride?: string;
}

export function createAppConfig(input: ConfigInput): AppConfig {
  const dataDir = input.dataDirOverride ?? joinSegments(input.localAppDataDir, APP_DATA_DIR_NAME);
  const programsDir = joinSegments(input.localAppDataDir, PROGRAMS_DIR_NAME, APP_DATA_DIR_NAME);
  const packDir = input.packDirOverride ?? joinSegments(dataDir, PACKS_DIR_NAME, DEFAULT_PACK_NAME);
  const packNodeModulesDir = joinSegments(packDir, NODE_MODULES_DIR_NAME);
  return {
    appVersion: input.appVersion,
    dataDir,
    programsDir,
    packDir,
    packNodeModulesDir,
    stageRootDir: joinSegments(packDir, STAGE_DIR_NAME),
    shimsDir: joinSegments(packDir, SHIMS_DIR_NAME),
    hostRuntimePath: joinSegments(packDir, HOST_DIR_NAME, HOST_RUNTIME_FILE),
    hostErrorViewPath: joinSegments(packDir, HOST_DIR_NAME, HOST_ERROR_VIEW_FILE),
    compatCssPath: joinSegments(packDir, COMPAT_CSS_FILE),
    tailwindBrowserPath: joinSegments(packNodeModulesDir, TAILWIND_BROWSER_BUNDLE_REL),
    onDemandCatalogPath: joinSegments(packDir, ON_DEMAND_CATALOG_FILE),
    packageJsonPath: joinSegments(packDir, PACKAGE_JSON_FILE),
    bunLockPath: joinSegments(packDir, BUN_LOCK_FILE),
    cacheDir: joinSegments(dataDir, CACHE_DIR_NAME),
    logsDir: joinSegments(dataDir, LOGS_DIR_NAME),
    daemonStateFile: joinSegments(dataDir, DAEMON_STATE_FILE),
    consentStateFile: joinSegments(dataDir, CONSENT_STATE_FILE),
    settingsStateFile: joinSegments(dataDir, SETTINGS_STATE_FILE),
    exePath: input.exePath || joinSegments(programsDir, WINDOWS_EXE_NAME),
    npmRegistryBaseUrl: NPM_REGISTRY_BASE_URL,
    daemonIdleTimeoutMs: DAEMON_IDLE_TIMEOUT_MS,
  };
}
