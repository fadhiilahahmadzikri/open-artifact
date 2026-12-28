/** Builds packs/claude/host assets and dist/open-artifact.exe. */
import { mkdirSync } from "node:fs";

const { version } = await Bun.file("package.json").json();

mkdirSync("packs/claude/host", { recursive: true });

// 1. Build ESM host runtime for staging bundles (keeps react external so one React copy runs).
const runtimeRes = await Bun.build({
  entrypoints: ["src/runtime/mount.ts"],
  outdir: "packs/claude/host",
  naming: "runtime.js",
  target: "browser",
  format: "esm",
  external: ["react", "react-dom", "react-dom/client"],
  minify: true,
});
if (!runtimeRes.success) {
  console.error(runtimeRes.logs.join("\n"));
  process.exit(1);
}

// 2. Build standalone IIFE error-view runtime for build error pages and embed inside exe.
const errorViewRes = await Bun.build({
  entrypoints: ["src/runtime/mount.ts"],
  target: "browser",
  format: "iife",
  minify: true,
});
if (!errorViewRes.success || !errorViewRes.outputs[0]) {
  console.error(errorViewRes.logs.join("\n"));
  process.exit(1);
}
const errorViewJs = await errorViewRes.outputs[0].text();
await Bun.write("packs/claude/host/error-view.js", errorViewJs);

// 3. Compile Windows executable with autoloadDotenv/autoloadBunfig disabled.
const result = await Bun.build({
  entrypoints: ["src/main.ts"],
  minify: true,
  sourcemap: "linked",
  define: {
    APP_VERSION: JSON.stringify(version),
    EMBEDDED_ERROR_VIEW_JS: JSON.stringify(errorViewJs),
  },
  compile: {
    target: "bun-windows-x64",
    outfile: "dist/open-artifact",
    // SECURITY: stops a bunfig.toml or .env next to an artifact from being loaded.
    autoloadDotenv: false,
    autoloadBunfig: false,
    ...(process.platform === "win32" && {
      windows: {
        title: "OpenArtifact",
        publisher: "OpenArtifact contributors",
        version,
        description: "Open React artifacts in your browser",
        icon: "assets/open-artifact.ico",
      },
    }),
  },
});

if (!result.success) {
  console.error(result.logs.join("\n"));
  process.exit(1);
}
console.log(`Built dist/open-artifact.exe ${version}`);
