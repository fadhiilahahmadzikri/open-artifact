/** Release gate. If any test here fails, do not ship. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundleArtifact } from "../../src/adapters/outbound/bun-bundler";

const root = mkdtempSync(join(tmpdir(), "oa-security-"));
const userDir = join(root, "stage", "user");
const canary = join(root, "CANARY");
const secret = "TOP_SECRET_VALUE";

beforeAll(async () => {
  await Bun.write(join(root, "secret.txt"), secret);
  await Bun.write(join(root, "node_modules/pkg/index.js"), "export default 1;");
  await Bun.write(
    join(userDir, "evil.ts"),
    `import { writeFileSync } from "node:fs";
     export function run() { writeFileSync(${JSON.stringify(canary)}, "x"); return "x"; }`,
  );
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

async function build(source: string) {
  const entry = join(userDir, "artifact.tsx");
  await Bun.write(entry, source);
  return bundleArtifact({ entry, userDir, shimsDir: join(root, "shims") });
}

const macro = (type: string) =>
  `import { run } from "./evil.ts" with { type: "${type}" };\nexport default run();`;

describe("an artifact cannot execute code on the host", () => {
  test.each(["macro", "\\u006dacro"])("macro attribute %s is refused", async (type) => {
    const outcome = await build(macro(type));
    expect(outcome.ok).toBe(false);
    expect(existsSync(canary)).toBe(false);
  });
});

describe("an artifact cannot read local files", () => {
  const absolute = JSON.stringify(join(root, "secret.txt"));
  test.each([
    ["absolute path", `import s from ${absolute}; export default s;`],
    ["parent folder", `import s from "../../secret.txt"; export default s;`],
    ["require", `export default require(${absolute});`],
    ["dynamic import", `export default import("../../secret.txt");`],
    ["traversal after a package", `import s from "pkg/../../secret.txt"; export default s;`],
  ])("%s is refused", async (_name, source) => {
    const outcome = await build(source);
    expect(outcome.ok).toBe(false);
    expect(JSON.stringify(outcome)).not.toContain(secret);
  });
});

test("an ordinary package import still builds", async () => {
  const outcome = await build(`import n from "pkg"; export default n;`);
  expect(outcome.ok).toBe(true);
});
