import type { ImportScanner } from "../../application/ports/ports";
import type { Artifact } from "../../domain/artifact/artifact";

const REQUIRE_RE = /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g;

export class BunImportScanner implements ImportScanner {
  scan(artifact: Artifact): readonly string[] {
    const transpiler = new Bun.Transpiler({ loader: artifact.kind });
    const found = new Set<string>();

    try {
      for (const entry of transpiler.scanImports(artifact.source)) {
        found.add(entry.path);
      }
    } catch {
      // Syntax errors are handled downstream by Bun.build so the user gets a formatted overlay.
    }

    for (const match of artifact.source.matchAll(REQUIRE_RE)) {
      const specifier = match[1];
      if (specifier) found.add(specifier);
    }

    return [...found];
  }
}
