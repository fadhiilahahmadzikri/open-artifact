import { mkdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { StagedArtifact, StagingArea } from "../../application/ports/ports";
import type { Artifact, ArtifactId } from "../../domain/artifact/artifact";
import type { AppConfig } from "../../shared/config/app-config";
import {
  STAGE_ARTIFACT_BASENAME,
  STAGE_ENTRY_FILE,
  STAGE_PRELUDE_FILE,
  STAGE_USER_DIR_NAME,
} from "../../shared/constants/artifact";
import { err, ok, type Result } from "../../shared/result";

export class FsStagingArea implements StagingArea {
  private readonly config: AppConfig;
  private readonly hostRuntimePath: string;

  constructor(config: AppConfig, hostRuntimePath: string) {
    this.config = config;
    this.hostRuntimePath = hostRuntimePath;
  }

  async stage(artifact: Artifact): Promise<Result<StagedArtifact, string>> {
    try {
      const stageRoot = join(this.config.stageRootDir, artifact.id);
      const userDir = join(stageRoot, STAGE_USER_DIR_NAME);
      mkdirSync(userDir, { recursive: true });

      const artifactFile = `${STAGE_ARTIFACT_BASENAME}.${artifact.kind}`;
      const stagedArtifactPath = join(userDir, artifactFile);
      await Bun.write(stagedArtifactPath, artifact.source);

      const runtimeImport = resolve(this.hostRuntimePath).replaceAll("\\", "/");
      const preludePath = join(stageRoot, STAGE_PRELUDE_FILE);
      const preludeImport = `./${STAGE_PRELUDE_FILE.replace(/\.ts$/, "")}`;
      const preludeSource = [
        'import React from "react";',
        'import * as ReactDOMLegacy from "react-dom";',
        'import * as ReactDOMClient from "react-dom/client";',
        `import { initHostRuntime } from ${JSON.stringify(runtimeImport)};`,
        "const hostGlobals = globalThis as typeof globalThis & {",
        "  React?: typeof React;",
        "  ReactDOM?: Record<string, unknown>;",
        "};",
        "hostGlobals.React = React;",
        "hostGlobals.ReactDOM = { ...ReactDOMLegacy, ...ReactDOMClient };",
        "initHostRuntime();",
        "",
      ].join("\n");
      await Bun.write(preludePath, preludeSource);

      const entryPath = join(stageRoot, STAGE_ENTRY_FILE);
      const artifactImport = `./${STAGE_USER_DIR_NAME}/${artifactFile}`;
      const entrySource = [
        'import { createElement, Component } from "react";',
        'import { createRoot } from "react-dom/client";',
        `import ${JSON.stringify(preludeImport)};`,
        `import { bootArtifact } from ${JSON.stringify(runtimeImport)};`,
        `import * as ArtifactModule from ${JSON.stringify(artifactImport)};`,
        "bootArtifact(ArtifactModule, { createElement, Component, createRoot });",
        "",
      ].join("\n");
      await Bun.write(entryPath, entrySource);

      return ok({
        artifact,
        entryPath,
        userDir,
        shimsDir: this.config.shimsDir,
      });
    } catch (caught) {
      return err(caught instanceof Error ? caught.message : String(caught));
    }
  }

  async cleanup(id: ArtifactId): Promise<void> {
    const stageRoot = join(this.config.stageRootDir, id);
    rmSync(stageRoot, { recursive: true, force: true });
  }
}
