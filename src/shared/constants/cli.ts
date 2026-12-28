export const APP_NAME = "open-artifact";
export const APP_DISPLAY_NAME = "OpenArtifact";

export const CLI_EXIT_CODES = {
  SUCCESS: 0,
  UNEXPECTED: 1,
  USAGE: 2,
  FILE_ERROR: 3,
  BUILD_FAILED: 4,
  CONSENT_REFUSED: 5,
  INSTALL_FAILED: 6,
} as const;

export const CLI_COMMANDS = {
  OPEN: "open",
  EXPORT: "export",
  DEPS: "deps",
  DEPS_LIST: "list",
  DEPS_RESET: "reset",
  DAEMON: "daemon",
  DAEMON_STATUS: "status",
  DAEMON_STOP: "stop",
  DOCTOR: "doctor",
  INTERNAL_DAEMON: "__daemon",
} as const;

export const CLI_FLAGS = {
  FILE: "-f",
  OUTPUT: "-o",
  APP_WINDOW: "--app-window",
  NO_WATCH: "--no-watch",
  NO_BROWSER: "--no-browser",
  FROM_SHELL: "--from-shell",
  VERSION: "--version",
  VERSION_SHORT: "-v",
  HELP: "--help",
  HELP_SHORT: "-h",
  END_OPTIONS: "--",
} as const;
