/** Generates THIRD_PARTY_NOTICES.txt from packs/claude/bun.lock and installed pack metadata. */
import { existsSync } from "node:fs";
import { join } from "node:path";

interface LockfileJson {
  readonly packages?: Record<string, readonly unknown[]>;
}

interface PackageMetaJson {
  readonly name?: string;
  readonly version?: string;
  readonly license?: string | { readonly type?: string };
  readonly homepage?: string;
  readonly repository?: string | { readonly url?: string };
}

function readLicense(meta: PackageMetaJson): string {
  if (typeof meta.license === "string") return meta.license;
  if (meta.license?.type) return meta.license.type;
  return "See package repository";
}

function readSource(meta: PackageMetaJson): string {
  if (typeof meta.homepage === "string" && meta.homepage) return meta.homepage;
  if (typeof meta.repository === "string" && meta.repository) return meta.repository;
  if (typeof meta.repository === "object" && meta.repository?.url) return meta.repository.url;
  return "";
}

const packDir = join(process.cwd(), "packs/claude");
const lockPath = join(packDir, "bun.lock");
if (!existsSync(lockPath)) {
  console.error("packs/claude/bun.lock not found.");
  process.exit(1);
}

const lockText = await Bun.file(lockPath).text();
const lockJson = Bun.JSONC.parse(lockText) as LockfileJson;
const pkgEntries = Object.entries(lockJson.packages ?? {}).sort(([a], [b]) => a.localeCompare(b));

const lines: string[] = [
  "THIRD-PARTY SOFTWARE NOTICES AND INFORMATION",
  "",
  "This distribution bundles the following open-source packages in the core compatibility pack (packs/claude):",
  "",
];

for (const [key, tuple] of pkgEntries) {
  const pkgSpec = typeof tuple[0] === "string" ? tuple[0] : key;
  const metaPath = join(packDir, "node_modules", ...key.split("/"), "package.json");
  let license = "Unknown";
  let source = "";
  if (existsSync(metaPath)) {
    const meta = (await Bun.file(metaPath).json()) as PackageMetaJson;
    license = readLicense(meta);
    source = readSource(meta);
  }
  lines.push(`- ${pkgSpec} (${license})${source ? ` - ${source}` : ""}`);
}

const outPath = process.argv[2] ?? "THIRD_PARTY_NOTICES.txt";
await Bun.write(outPath, `${lines.join("\n")}\n`);
console.log(`Generated ${outPath} (${pkgEntries.length} packages)`);
