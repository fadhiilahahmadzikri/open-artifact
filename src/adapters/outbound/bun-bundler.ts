/** The ONLY place in the codebase allowed to call Bun.build() on user code. */
import { join, resolve, sep } from "node:path";
import type { BunPlugin } from "bun";
import type { BuildFailure, Bundle, Bundler, StagedArtifact } from "../../application/ports/ports";
import { classifySpecifier } from "../../domain/policy/import-policy";
import { err, ok, type Result } from "../../shared/result";

export interface BundleRequest {
  /** Host-generated entry file. Trusted. */
  readonly entry: string;
  /** Staging folder that holds the untrusted artifact and nothing else. */
  readonly userDir: string;
  /** Folder with our shadcn/ui and utility shims. Trusted. */
  readonly shimsDir: string;
}

export type BundleOutcome =
  { ok: true; js: string; css: string } | { ok: false; messages: string[] };

function importJail({ userDir, shimsDir }: BundleRequest): BunPlugin {
  const untrusted = resolve(userDir) + sep;
  return {
    name: "import-jail",
    setup(build) {
      build.onResolve({ filter: /.*/ }, (args) => {
        if (!args.importer.startsWith(untrusted)) return undefined;
        const verdict = classifySpecifier(args.path);
        if (verdict === "rejected") throw new Error(`Blocked import: ${args.path}`);
        if (verdict === "package") return undefined;
        const extension = args.path === "@/lib/utils" ? ".ts" : ".tsx";
        return { path: join(resolve(shimsDir), args.path.slice(2) + extension) };
      });
    },
  };
}

function formatBuildLog(log: BuildMessage | ResolveMessage, displayName?: string): string {
  const pos = log.position;
  if (!pos) return String(log.message ?? log);
  const fileLabel = displayName ?? pos.file;
  const header = `${fileLabel}:${pos.line}:${pos.column + 1} - ${log.message}`;
  if (!pos.lineText) return header;
  const gutter = String(pos.line);
  const caretPad = " ".repeat(Math.max(0, pos.column));
  return `${header}\n${gutter} | ${pos.lineText}\n${" ".repeat(gutter.length)} | ${caretPad}^`;
}

export async function bundleArtifact(
  request: BundleRequest,
  displayName?: string,
): Promise<BundleOutcome> {
  const config: Bun.BuildConfig & { macros: false } = {
    entrypoints: [request.entry],
    target: "browser",
    format: "esm",
    minify: true,
    throw: false,
    // SECURITY: without this, artifact code runs on the host at build time.
    // Not declared in bun-types 1.4.5. tests/security guards it on every upgrade.
    macros: false,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [importJail(request)],
  };
  const result = await Bun.build(config);
  if (!result.success) {
    return { ok: false, messages: result.logs.map((log) => formatBuildLog(log, displayName)) };
  }

  let js = "";
  let css = "";
  for (const output of result.outputs) {
    if (output.path.endsWith(".css")) css += await output.text();
    else js += await output.text();
  }
  return { ok: true, js, css };
}

export class BunBundlerAdapter implements Bundler {
  async bundle(staged: StagedArtifact): Promise<Result<Bundle, BuildFailure>> {
    const outcome = await bundleArtifact(
      {
        entry: staged.entryPath,
        userDir: staged.userDir,
        shimsDir: staged.shimsDir,
      },
      staged.artifact.fileName,
    );
    if (!outcome.ok) {
      return err({ messages: outcome.messages });
    }
    return ok({ js: outcome.js, css: outcome.css });
  }
}
