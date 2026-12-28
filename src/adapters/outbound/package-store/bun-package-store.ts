import { existsSync } from "node:fs";
import { join } from "node:path";
import type { PackageStore } from "../../../application/ports/ports";
import type { InstalledPackage, PackageCandidate } from "../../../domain/dependency/dependency";
import type { AppConfig } from "../../../shared/config/app-config";
import {
  BUN_ADD_FLAGS,
  BUN_BE_BUN_ENV_KEY,
  BUN_BE_BUN_ENV_VALUE,
  MINIMUM_RELEASE_AGE_SECONDS,
} from "../../../shared/constants/security";
import { PACKAGE_JSON_FILE } from "../../../shared/constants/storage";
import { err, ok, type Result } from "../../../shared/result";
import { inspectPackagesFromRegistry } from "./npm-registry-inspector";

interface PackPackageJson {
  readonly dependencies?: Record<string, string>;
}

export class BunPackageStore implements PackageStore {
  private readonly config: AppConfig;
  private readonly coreDependencies: ReadonlySet<string> | null;

  constructor(config: AppConfig, coreDependencies?: ReadonlySet<string>) {
    this.config = config;
    this.coreDependencies = coreDependencies ?? null;
  }

  async missing(names: readonly string[]): Promise<readonly string[]> {
    const out: string[] = [];
    for (const name of names) {
      const pkgJson = join(this.config.packNodeModulesDir, ...name.split("/"), PACKAGE_JSON_FILE);
      if (!existsSync(pkgJson)) {
        out.push(name);
      }
    }
    return out;
  }

  async inspect(names: readonly string[]): Promise<Result<readonly PackageCandidate[], string>> {
    return inspectPackagesFromRegistry(this.config, names);
  }

  async install(approved: readonly PackageCandidate[]): Promise<Result<void, string>> {
    if (approved.length === 0) return ok(undefined);
    const specs = approved.map((pkg) => `${pkg.name}@${pkg.version}`);

    // SECURITY: always enforce exact pins, --ignore-scripts, and 14-day release age.
    const args = [
      "add",
      ...specs,
      BUN_ADD_FLAGS.EXACT,
      BUN_ADD_FLAGS.IGNORE_SCRIPTS,
      BUN_ADD_FLAGS.MINIMUM_RELEASE_AGE,
      String(MINIMUM_RELEASE_AGE_SECONDS),
    ];

    const proc = Bun.spawn([this.config.exePath, ...args], {
      cwd: this.config.packDir,
      env: {
        ...process.env,
        [BUN_BE_BUN_ENV_KEY]: BUN_BE_BUN_ENV_VALUE,
      },
      stdout: "pipe",
      stderr: "pipe",
    });

    const exitCode = await proc.exited;
    if (exitCode !== 0) {
      const stderr = await new Response(proc.stderr).text();
      return err(`Package installation failed (exit ${exitCode}): ${stderr.trim()}`);
    }
    return ok(undefined);
  }

  async listInstalled(): Promise<readonly InstalledPackage[]> {
    if (!existsSync(this.config.packageJsonPath)) return [];
    const pkg = (await Bun.file(this.config.packageJsonPath).json()) as PackPackageJson;
    const deps = pkg.dependencies ?? {};
    return Object.entries(deps)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, version]) => ({
        name,
        version,
        isCore: this.coreDependencies ? this.coreDependencies.has(name) : true,
      }));
  }

  async resetOnDemand(): Promise<Result<void, string>> {
    if (!this.coreDependencies) return ok(undefined);
    const installed = await this.listInstalled();
    const extra = installed.filter((p) => !p.isCore).map((p) => p.name);
    if (extra.length === 0) return ok(undefined);

    const proc = Bun.spawn([this.config.exePath, "remove", ...extra], {
      cwd: this.config.packDir,
      env: {
        ...process.env,
        [BUN_BE_BUN_ENV_KEY]: BUN_BE_BUN_ENV_VALUE,
      },
      stdout: "pipe",
      stderr: "pipe",
    });
    const exitCode = await proc.exited;
    if (exitCode !== 0) {
      const stderr = await new Response(proc.stderr).text();
      return err(`Could not reset on-demand packages: ${stderr.trim()}`);
    }
    return ok(undefined);
  }
}
