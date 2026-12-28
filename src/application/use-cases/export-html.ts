import { replaceExtension } from "../../domain/artifact/normalize-source";
import { DEFAULT_EXPORT_EXTENSION } from "../../shared/constants/artifact";
import { UI_MESSAGES } from "../../shared/constants/messages";
import { type AppFailure, createFailure } from "../../shared/errors";
import type { Logger } from "../../shared/logger";
import { err, ok, type Result } from "../../shared/result";
import type { BrowserLauncher, HtmlExporter, PreviewHost } from "../ports/ports";
import { type PipelineDeps, prepareArtifactBundle } from "./artifact-pipeline";

export interface ExportHtmlDeps extends PipelineDeps {
  readonly exporter: HtmlExporter;
  readonly previewHost: PreviewHost;
  readonly browserLauncher: BrowserLauncher;
  readonly logger: Logger;
}

export interface ExportHtmlCommand {
  readonly filePath: string;
  readonly outputPath?: string;
  readonly fromShell: boolean;
}

export interface ExportHtmlOutput {
  readonly outputPath: string;
}

export class ExportHtmlUseCase {
  private readonly deps: ExportHtmlDeps;

  constructor(deps: ExportHtmlDeps) {
    this.deps = deps;
  }

  async execute(cmd: ExportHtmlCommand): Promise<Result<ExportHtmlOutput, AppFailure>> {
    const prepared = await prepareArtifactBundle(this.deps, cmd.filePath);
    if (!prepared.ok) {
      const failure =
        prepared.error.kind === "build"
          ? createFailure("BUILD_FAILED", UI_MESSAGES.BUILD_ERROR_TITLE, {
              details: prepared.error.buildFailure.messages,
            })
          : prepared.error.failure;

      if (cmd.fromShell && failure.code !== "CONSENT_REFUSED") {
        const errUrl = await this.deps.previewHost.publishShellError(
          UI_MESSAGES.SHELL_ERROR_TITLE,
          failure.message,
          failure.details,
        );
        await this.deps.browserLauncher.open(errUrl, "tab");
      }
      return err(failure);
    }

    const { artifact, bundle, permissions } = prepared.value;
    const targetPath =
      cmd.outputPath ?? replaceExtension(artifact.absolutePath, DEFAULT_EXPORT_EXTENSION);
    const written = await this.deps.exporter.exportToFile({
      artifact,
      bundle,
      outputPath: targetPath,
      permissions,
    });

    if (!written.ok) {
      const failure = createFailure("UNEXPECTED", written.error);
      if (cmd.fromShell) {
        const errUrl = await this.deps.previewHost.publishShellError(
          UI_MESSAGES.SHELL_ERROR_TITLE,
          failure.message,
        );
        await this.deps.browserLauncher.open(errUrl, "tab");
      }
      this.deps.logger.error("HTML export failed", { error: written.error });
      return err(failure);
    }

    return ok({ outputPath: written.value });
  }
}
