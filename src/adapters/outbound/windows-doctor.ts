import { existsSync } from "node:fs";
import { join } from "node:path";
import type { DaemonControl, DoctorInspector, DoctorReport } from "../../application/ports/ports";
import type { AppConfig } from "../../shared/config/app-config";
import { WINDOWS_REGISTRY_PATHS } from "../../shared/constants/storage";
import { WINDOWS_REG_EXE, WINDOWS_REG_QUERY_CMD } from "../../shared/constants/windows";

function queryRegistryKey(key: string): boolean {
  if (process.platform !== "win32") return false;
  const res = Bun.spawnSync([WINDOWS_REG_EXE, WINDOWS_REG_QUERY_CMD, key], {
    stdout: "ignore",
    stderr: "ignore",
  });
  return res.exitCode === 0;
}

export class WindowsDoctorInspector implements DoctorInspector {
  private readonly config: AppConfig;
  private readonly daemonControl: DaemonControl;

  constructor(config: AppConfig, daemonControl: DaemonControl) {
    this.config = config;
    this.daemonControl = daemonControl;
  }

  async inspect(): Promise<DoctorReport> {
    const issues: string[] = [];
    const requiredPackFiles = [
      this.config.packageJsonPath,
      this.config.bunLockPath,
      join(this.config.packNodeModulesDir, "react", "package.json"),
      this.config.tailwindBrowserPath,
      join(this.config.shimsDir, "lib", "utils.ts"),
    ];

    const missingFiles = requiredPackFiles.filter((p) => !existsSync(p));
    const packHealthy = missingFiles.length === 0;
    if (!packHealthy) {
      issues.push(`Pack missing files: ${missingFiles.join(", ")}`);
    }

    const progIdPresent = queryRegistryKey(WINDOWS_REGISTRY_PATHS.PROG_ID);
    const jsxAssoc = queryRegistryKey(WINDOWS_REGISTRY_PATHS.JSX_OPEN_WITH);
    const tsxAssoc = queryRegistryKey(WINDOWS_REGISTRY_PATHS.TSX_OPEN_WITH);
    const registryRegistered = progIdPresent && jsxAssoc && tsxAssoc;
    if (!registryRegistered) {
      issues.push("Windows file associations not registered (install via OpenArtifact Setup).");
    }

    const daemonStatus = await this.daemonControl.status();

    return {
      appVersion: this.config.appVersion,
      runtimeVersion: Bun.version,
      packHealthy,
      packPath: this.config.packDir,
      registryRegistered,
      daemonRunning: daemonStatus.running,
      daemonPort: daemonStatus.port,
      issues,
    };
  }
}
