import { existsSync } from "node:fs";
import { join } from "node:path";
import type { BrowserLauncher } from "../../application/ports/ports";
import {
  WINDOWS_EDGE_APP_FLAG_PREFIX,
  WINDOWS_EDGE_PATHS,
  WINDOWS_SHELL_OPEN_EXE,
  WINDOWS_SHELL_OPEN_HANDLER,
} from "../../shared/constants/windows";

function findEdgeExecutable(): string | null {
  const roots = [
    process.env["ProgramFiles(x86)"] ?? "",
    process.env.ProgramFiles ?? "",
    process.env.LOCALAPPDATA ?? "",
  ].filter(Boolean);
  for (const root of roots) {
    for (const rel of WINDOWS_EDGE_PATHS) {
      const candidate = join(root, rel);
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

export class WindowsBrowserLauncher implements BrowserLauncher {
  async open(url: URL, mode: "tab" | "app-window"): Promise<void> {
    const target = url.toString();
    if (process.platform !== "win32") return;

    if (mode === "app-window") {
      const edge = findEdgeExecutable();
      if (edge) {
        const proc = Bun.spawn([edge, `${WINDOWS_EDGE_APP_FLAG_PREFIX}${target}`], {
          detached: true,
          stdio: ["ignore", "ignore", "ignore"],
          windowsHide: false,
        });
        proc.unref();
        return;
      }
    }

    const proc = Bun.spawn([WINDOWS_SHELL_OPEN_EXE, WINDOWS_SHELL_OPEN_HANDLER, target], {
      detached: true,
      stdio: ["ignore", "ignore", "ignore"],
      windowsHide: true,
    });
    proc.unref();
  }
}
