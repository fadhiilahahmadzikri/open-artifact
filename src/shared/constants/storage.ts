export const APP_DATA_DIR_NAME = "OpenArtifact";
export const PROGRAMS_DIR_NAME = "Programs";
export const PACKS_DIR_NAME = "packs";
export const DEFAULT_PACK_NAME = "claude";
export const CACHE_DIR_NAME = "cache";
export const LOGS_DIR_NAME = "logs";
export const SHIMS_DIR_NAME = "shims";
export const HOST_DIR_NAME = "host";
export const HOST_RUNTIME_FILE = "runtime.js";
export const HOST_ERROR_VIEW_FILE = "error-view.js";
export const NODE_MODULES_DIR_NAME = "node_modules";

export const CORE_PACK_PACKAGES: readonly string[] = [
  "@tailwindcss/browser",
  "chart.js",
  "class-variance-authority",
  "clsx",
  "d3",
  "lodash",
  "lucide-react",
  "papaparse",
  "react",
  "react-dom",
  "recharts",
  "tailwind-merge",
];

export const DAEMON_STATE_FILE = "daemon.json";
export const CONSENT_STATE_FILE = "consent.json";
export const SETTINGS_STATE_FILE = "settings.json";
export const ON_DEMAND_CATALOG_FILE = "on-demand.json";
export const COMPAT_CSS_FILE = "compat.css";
export const PACKAGE_JSON_FILE = "package.json";
export const BUN_LOCK_FILE = "bun.lock";
export const TAILWIND_BROWSER_BUNDLE_REL = "@tailwindcss/browser/dist/index.global.js";

export const WINDOWS_EXE_NAME = "open-artifact.exe";
export const WINDOWS_LAUNCHER_NAME = "open-artifactw.exe";
export const WINDOWS_PROG_ID = "OpenArtifact.Component";

export const WINDOWS_REGISTRY_PATHS = {
  PROG_ID: `HKCU\\Software\\Classes\\${WINDOWS_PROG_ID}`,
  JSX_OPEN_WITH: "HKCU\\Software\\Classes\\.jsx\\OpenWithProgids",
  TSX_OPEN_WITH: "HKCU\\Software\\Classes\\.tsx\\OpenWithProgids",
  JSX_VERB: "HKCU\\Software\\Classes\\SystemFileAssociations\\.jsx\\shell\\OpenArtifact",
  TSX_VERB: "HKCU\\Software\\Classes\\SystemFileAssociations\\.tsx\\shell\\OpenArtifact",
} as const;
