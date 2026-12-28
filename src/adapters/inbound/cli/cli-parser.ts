import { CLI_COMMANDS, CLI_FLAGS } from "../../../shared/constants/cli";
import { err, ok, type Result } from "../../../shared/result";

export type CliAction =
  | {
      readonly kind: "open";
      readonly filePath: string;
      readonly appWindow: boolean;
      readonly watch: boolean;
      readonly openBrowser: boolean;
      readonly fromShell: boolean;
    }
  | {
      readonly kind: "export";
      readonly filePath: string;
      readonly outputPath?: string;
      readonly fromShell: boolean;
    }
  | { readonly kind: "deps-list" }
  | { readonly kind: "deps-reset" }
  | { readonly kind: "daemon-status" }
  | { readonly kind: "daemon-stop" }
  | { readonly kind: "doctor" }
  | { readonly kind: "version" }
  | { readonly kind: "help" }
  | { readonly kind: "internal-daemon" };

export function parseCliArgs(argv: readonly string[]): Result<CliAction, string> {
  if (argv.length === 0) return err("No command provided.");

  const first = argv[0];
  if (first === CLI_FLAGS.VERSION || first === CLI_FLAGS.VERSION_SHORT) {
    return ok({ kind: "version" });
  }
  if (first === CLI_FLAGS.HELP || first === CLI_FLAGS.HELP_SHORT) {
    return ok({ kind: "help" });
  }
  if (first === CLI_COMMANDS.INTERNAL_DAEMON) {
    return ok({ kind: "internal-daemon" });
  }
  if (first === CLI_COMMANDS.DOCTOR) {
    return ok({ kind: "doctor" });
  }
  if (first === CLI_COMMANDS.DEPS) {
    const sub = argv[1];
    if (sub === CLI_COMMANDS.DEPS_LIST) return ok({ kind: "deps-list" });
    if (sub === CLI_COMMANDS.DEPS_RESET) return ok({ kind: "deps-reset" });
    return err("Expected `deps list` or `deps reset`.");
  }
  if (first === CLI_COMMANDS.DAEMON) {
    const sub = argv[1];
    if (sub === CLI_COMMANDS.DAEMON_STATUS) return ok({ kind: "daemon-status" });
    if (sub === CLI_COMMANDS.DAEMON_STOP) return ok({ kind: "daemon-stop" });
    return err("Expected `daemon status` or `daemon stop`.");
  }

  if (first === CLI_FLAGS.FILE || first === CLI_COMMANDS.OPEN) {
    return parseOpenArgs(first === CLI_FLAGS.FILE ? argv : argv.slice(1));
  }
  if (first === CLI_COMMANDS.EXPORT) {
    return parseExportArgs(argv.slice(1));
  }

  return err(`Unknown command: ${first}`);
}

function parseOpenArgs(args: readonly string[]): Result<CliAction, string> {
  let filePath: string | undefined;
  let appWindow = false;
  let watch = true;
  let openBrowser = true;
  let fromShell = false;
  let afterEndOptions = false;

  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (token === undefined) continue;
    if (!afterEndOptions && token === CLI_FLAGS.END_OPTIONS) {
      afterEndOptions = true;
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.FILE) {
      filePath = args[++i];
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.APP_WINDOW) {
      appWindow = true;
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.NO_WATCH) {
      watch = false;
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.NO_BROWSER) {
      openBrowser = false;
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.FROM_SHELL) {
      fromShell = true;
      continue;
    }
    if (!afterEndOptions && token.startsWith("-")) {
      return err(`Unknown flag: ${token}`);
    }
    if (!filePath) filePath = token;
  }

  if (!filePath) return err("Missing artifact file path.");
  return ok({ kind: "open", filePath, appWindow, watch, openBrowser, fromShell });
}

function parseExportArgs(args: readonly string[]): Result<CliAction, string> {
  let filePath: string | undefined;
  let outputPath: string | undefined;
  let fromShell = false;
  let afterEndOptions = false;

  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (token === undefined) continue;
    if (!afterEndOptions && token === CLI_FLAGS.END_OPTIONS) {
      afterEndOptions = true;
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.OUTPUT) {
      outputPath = args[++i];
      if (!outputPath) return err("Missing output path after -o.");
      continue;
    }
    if (!afterEndOptions && token === CLI_FLAGS.FROM_SHELL) {
      fromShell = true;
      continue;
    }
    if (!afterEndOptions && token.startsWith("-")) {
      return err(`Unknown flag: ${token}`);
    }
    if (!filePath) filePath = token;
  }

  if (!filePath) return err("Missing artifact file path.");
  return ok({ kind: "export", filePath, outputPath, fromShell });
}
