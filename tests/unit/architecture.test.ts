/** Enforces the hexagonal dependency rule and adapter isolation. */
import { expect, test } from "bun:test";
import { join } from "node:path";

const rules: Record<string, RegExp> = {
  domain: /from "(bun|node:|.*\/(application|adapters)\/)/,
  application: /from "(bun|node:|.*\/adapters\/)/,
};

test.each(Object.entries(rules))("%s does not import outward", async (layer, forbidden) => {
  const base = join(import.meta.dir, "../../src", layer);
  const offenders: string[] = [];
  for await (const file of new Bun.Glob("**/*.ts").scan(base)) {
    if (forbidden.test(await Bun.file(join(base, file)).text())) offenders.push(file);
  }
  expect(offenders).toEqual([]);
});

test("adapters do not import other adapter groups", async () => {
  const adaptersBase = join(import.meta.dir, "../../src/adapters");
  const offenders: string[] = [];

  for await (const file of new Bun.Glob("**/*.ts").scan(adaptersBase)) {
    const normalized = file.replaceAll("\\", "/");
    const content = await Bun.file(join(adaptersBase, file)).text();

    if (normalized.startsWith("inbound/")) {
      if (/from\s+["'][^"']*\/outbound\//.test(content)) offenders.push(normalized);
      const group = normalized.split("/")[1];
      const otherGroup = group === "cli" ? "http" : "cli";
      if (new RegExp(`from\\s+["'][^"']*\\/${otherGroup}\\/`).test(content)) {
        offenders.push(normalized);
      }
    }

    if (normalized.startsWith("outbound/")) {
      if (/from\s+["'][^"']*\/inbound\//.test(content)) offenders.push(normalized);
      const parts = normalized.split("/");
      // Top-level outbound files may not import siblings; grouped outbound/<dir>/ may import only within itself.
      if (parts.length === 2 && /from\s+["']\.\.?\//.test(content)) {
        const relativeImports = [...content.matchAll(/from\s+["'](\.\.?\/[^"']+)["']/g)]
          .map((m) => m[1] ?? "")
          .filter((p) => !p.startsWith("../../"));
        for (const rel of relativeImports) offenders.push(`${normalized} -> ${rel}`);
      }
      if (parts.length > 2 && /from\s+["']\.\.\//.test(content)) {
        const parentImports = [...content.matchAll(/from\s+["'](\.\.\/[^"']+)["']/g)]
          .map((m) => m[1] ?? "")
          .filter((p) => !p.startsWith("../../../"));
        for (const rel of parentImports) offenders.push(`${normalized} -> ${rel}`);
      }
    }
  }

  expect(offenders).toEqual([]);
});
