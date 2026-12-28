import { classifySpecifier } from "../policy/import-policy";

export interface PackageCandidate {
  readonly name: string;
  readonly version: string;
  readonly publishedAt: string;
  readonly hasInstallScripts: boolean;
}

export interface InstalledPackage {
  readonly name: string;
  readonly version: string;
  readonly isCore: boolean;
}

export type ConsentDecision = "approved" | "denied";

export interface SpecifierPartition {
  readonly virtual: readonly string[];
  readonly packages: readonly string[];
  readonly rejected: readonly string[];
}

export function extractPackageName(specifier: string): string {
  const parts = specifier.split("/");
  if (specifier.startsWith("@") && parts.length >= 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0] ?? specifier;
}

export function collectPackageNames(specifiers: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const spec of specifiers) {
    const pkg = extractPackageName(spec);
    if (!seen.has(pkg)) {
      seen.add(pkg);
      names.push(pkg);
    }
  }
  return names;
}

export function partitionSpecifiers(specifiers: readonly string[]): SpecifierPartition {
  const virtual: string[] = [];
  const packageSpecifiers: string[] = [];
  const rejected: string[] = [];

  for (const spec of specifiers) {
    const verdict = classifySpecifier(spec);
    if (verdict === "virtual") virtual.push(spec);
    else if (verdict === "package") packageSpecifiers.push(spec);
    else rejected.push(spec);
  }

  return {
    virtual,
    packages: collectPackageNames(packageSpecifiers),
    rejected,
  };
}
