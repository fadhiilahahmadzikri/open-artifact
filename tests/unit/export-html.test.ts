import { describe, expect, test } from "bun:test";
import type { ExportHtmlInput, HtmlExporter } from "../../src/application/ports/ports";
import { ExportHtmlUseCase } from "../../src/application/use-cases/export-html";
import type { Artifact, ArtifactId } from "../../src/domain/artifact/artifact";
import { noopLogger } from "../../src/shared/logger";
import { err, ok } from "../../src/shared/result";

describe("ExportHtmlUseCase", () => {
  test("exports beside source by default when outputPath is omitted", async () => {
    let captured: ExportHtmlInput | null = null;
    const artifact: Artifact = {
      id: "id1" as ArtifactId,
      absolutePath: "C:\\work\\my-chart.tsx",
      fileName: "my-chart.tsx",
      kind: "tsx",
      source: "export default function Chart() { return <div />; }",
      rawSizeBytes: 50,
    };
    const exporter: HtmlExporter = {
      async exportToFile(input) {
        captured = input;
        return ok(input.outputPath);
      },
    };
    const useCase = new ExportHtmlUseCase({
      appVersion: "1.0.0",
      reader: {
        async read() {
          return ok(artifact);
        },
      },
      scanner: { scan: () => ["react"] },
      hasher: { hash: () => "k1" },
      packReader: { readPackLockHash: async () => "lock1" },
      staging: {
        async stage(item) {
          return ok({
            artifact: item,
            entryPath: "/s/main.tsx",
            userDir: "/s/user",
            shimsDir: "/sh",
          });
        },
        async cleanup() {},
      },
      bundler: {
        async bundle() {
          return ok({ js: "bundle()", css: "" });
        },
      },
      cache: {
        async get() {
          return null;
        },
        async set() {},
        async clear() {},
      },
      packageStore: {
        async missing() {
          return [];
        },
        async inspect() {
          return ok([]);
        },
        async install() {
          return ok(undefined);
        },
        async listInstalled() {
          return [];
        },
        async resetOnDemand() {
          return ok(undefined);
        },
      },
      consentStore: {
        async getApprovedPackages() {
          return [];
        },
        async recordApprovedPackages() {},
        async getPermissions() {
          return { allowNetwork: false, allowEval: false };
        },
        async setPermissions() {},
        async resetAll() {},
      },
      consentGate: {
        async ask() {
          return "approved";
        },
      },
      previewHost: {
        async publish() {
          return new URL("http://a-id1.localhost:51000/");
        },
        async publishBuildError() {
          return new URL("http://a-id1.localhost:51000/");
        },
        async publishShellError() {
          return new URL("http://control.localhost:51000/error");
        },
        reload() {},
      },
      browserLauncher: { async open() {} },
      exporter,
      logger: noopLogger,
    });

    const result = await useCase.execute({
      filePath: "C:\\work\\my-chart.tsx",
      fromShell: false,
    });
    expect(result).toEqual(ok({ outputPath: "C:\\work\\my-chart.html" }));
    expect(captured).not.toBeNull();
    expect((captured as ExportHtmlInput | null)?.artifact.fileName).toBe("my-chart.tsx");
  });

  test("returns error without writing when bundler fails", async () => {
    const artifact: Artifact = {
      id: "id1" as ArtifactId,
      absolutePath: "C:\\work\\broken.jsx",
      fileName: "broken.jsx",
      kind: "jsx",
      source: "export default (",
      rawSizeBytes: 16,
    };
    let exported = false;
    const useCase = new ExportHtmlUseCase({
      appVersion: "1.0.0",
      reader: {
        async read() {
          return ok(artifact);
        },
      },
      scanner: { scan: () => [] },
      hasher: { hash: () => "k1" },
      packReader: { readPackLockHash: async () => "lock1" },
      staging: {
        async stage(item) {
          return ok({
            artifact: item,
            entryPath: "/s/main.tsx",
            userDir: "/s/user",
            shimsDir: "/sh",
          });
        },
        async cleanup() {},
      },
      bundler: {
        async bundle() {
          return err({ messages: ["SyntaxError"] });
        },
      },
      cache: {
        async get() {
          return null;
        },
        async set() {},
        async clear() {},
      },
      packageStore: {
        async missing() {
          return [];
        },
        async inspect() {
          return ok([]);
        },
        async install() {
          return ok(undefined);
        },
        async listInstalled() {
          return [];
        },
        async resetOnDemand() {
          return ok(undefined);
        },
      },
      consentStore: {
        async getApprovedPackages() {
          return [];
        },
        async recordApprovedPackages() {},
        async getPermissions() {
          return { allowNetwork: false, allowEval: false };
        },
        async setPermissions() {},
        async resetAll() {},
      },
      consentGate: {
        async ask() {
          return "denied";
        },
      },
      previewHost: {
        async publish() {
          return new URL("http://a-id1.localhost:51000/");
        },
        async publishBuildError() {
          return new URL("http://a-id1.localhost:51000/");
        },
        async publishShellError() {
          return new URL("http://control.localhost:51000/error");
        },
        reload() {},
      },
      browserLauncher: { async open() {} },
      exporter: {
        async exportToFile(input) {
          exported = true;
          return ok(input.outputPath);
        },
      },
      logger: noopLogger,
    });

    const result = await useCase.execute({
      filePath: "C:\\work\\broken.jsx",
      fromShell: false,
    });
    expect(result.ok).toBe(false);
    expect(exported).toBe(false);
  });
});
