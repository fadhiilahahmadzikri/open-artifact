import { existsSync } from "node:fs";
import type { PackageCandidate } from "../../../domain/dependency/dependency";
import type { AppConfig } from "../../../shared/config/app-config";
import { MINIMUM_RELEASE_AGE_SECONDS } from "../../../shared/constants/security";
import { err, ok, type Result } from "../../../shared/result";

interface OnDemandCatalog {
  readonly packages?: Record<string, string>;
}

interface RegistryVersionMeta {
  readonly version?: string;
  readonly scripts?: Record<string, string>;
}

interface RegistryPackageResponse {
  readonly name?: string;
  readonly time?: Record<string, string>;
  readonly versions?: Record<string, RegistryVersionMeta>;
}

const INSTALL_SCRIPT_KEYS = ["preinstall", "install", "postinstall"] as const;

function hasInstallScripts(meta: RegistryVersionMeta | undefined): boolean {
  const scripts = meta?.scripts;
  if (!scripts) return false;
  return INSTALL_SCRIPT_KEYS.some(
    (key) => typeof scripts[key] === "string" && scripts[key].length > 0,
  );
}

function isOldEnough(publishedIso: string | undefined, nowMs: number): boolean {
  if (!publishedIso) return false;
  const parsed = Date.parse(publishedIso);
  if (Number.isNaN(parsed)) return false;
  return nowMs - parsed >= MINIMUM_RELEASE_AGE_SECONDS * 1000;
}

function compareSemverDesc(a: string, b: string): number {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function inspectPackagesFromRegistry(
  config: AppConfig,
  names: readonly string[],
): Promise<Result<readonly PackageCandidate[], string>> {
  const catalog = await readOnDemandCatalog(config.onDemandCatalogPath);
  const nowMs = Date.now();
  const candidates: PackageCandidate[] = [];

  for (const name of names) {
    const encodedName = name.startsWith("@")
      ? `@${encodeURIComponent(name.slice(1))}`
      : encodeURIComponent(name);
    const url = `${config.npmRegistryBaseUrl}/${encodedName}`;

    let data: RegistryPackageResponse;
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) {
        return err(`Could not inspect package "${name}" from registry (HTTP ${res.status}).`);
      }
      data = (await res.json()) as RegistryPackageResponse;
    } catch (caught) {
      const detail = caught instanceof Error ? caught.message : String(caught);
      return err(`Cannot inspect missing package "${name}" offline: ${detail}`);
    }

    const times = data.time ?? {};
    const versions = data.versions ?? {};
    const pinned = catalog[name];

    if (pinned) {
      const publishedAt = times[pinned];
      if (!publishedAt || !isOldEnough(publishedAt, nowMs)) {
        return err(`Pinned version ${name}@${pinned} does not meet the 14-day release-age rule.`);
      }
      candidates.push({
        name,
        version: pinned,
        publishedAt,
        hasInstallScripts: hasInstallScripts(versions[pinned]),
      });
      continue;
    }

    const eligible = Object.keys(versions)
      .filter((ver) => !ver.includes("-") && isOldEnough(times[ver], nowMs))
      .sort(compareSemverDesc);

    const chosen = eligible[0];
    const publishedAt = chosen ? times[chosen] : undefined;
    if (!chosen || !publishedAt) {
      return err(
        `No release of "${name}" is at least ${MINIMUM_RELEASE_AGE_SECONDS / 86400} days old.`,
      );
    }

    candidates.push({
      name,
      version: chosen,
      publishedAt,
      hasInstallScripts: hasInstallScripts(versions[chosen]),
    });
  }

  return ok(candidates);
}

async function readOnDemandCatalog(catalogPath: string): Promise<Record<string, string>> {
  if (!existsSync(catalogPath)) return {};
  try {
    const parsed = (await Bun.file(catalogPath).json()) as OnDemandCatalog;
    return parsed.packages ?? {};
  } catch {
    return {};
  }
}
