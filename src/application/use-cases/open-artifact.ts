import { UI_MESSAGES } from "../../shared/constants/messages";
import { type AppFailure, createFailure } from "../../shared/errors";
import type { Logger } from "../../shared/logger";
import { err, ok, type Result } from "../../shared/result";
import type { BrowserLauncher, FileWatcher, PreviewHost } from "../ports/ports";
import { type PipelineDeps, prepareArtifactBundle } from "./artifact-pipeline";

export interface OpenArtifactDeps extends PipelineDeps {
  readonly previewHost: PreviewHost;
  readonly browserLauncher: BrowserLauncher;
  readonly fileWatcher: FileWatcher;
  readonly logger: Logger;
}

export interface OpenArtifactCommand {
  readonly filePath: string;
  readonly appWindow: boolean;
  readonly watch: boolean;
  readonly openBrowser: boolean;
  readonly fromShell: boolean;
}

export interface OpenArtifactOutput {
  readonly url: URL;
  readonly watcher?: Disposable;
}

export class OpenArtifactUseCase {
  private readonly deps: OpenArtifactDeps;

  constructor(deps: OpenArtifactDeps) {
    this.deps = deps;
  }

  async execute(cmd: OpenArtifactCommand): Promise<Result<OpenArtifactOutput, AppFailure>> {
    const mode = cmd.appWindow ? "app-window" : "tab";
    const outcome = await this.openOnce(cmd.filePath, cmd.openBrowser, cmd.fromShell, mode);

    if (cmd.watch && (outcome.ok || outcome.canWatch)) {
      const watcher = this.deps.fileWatcher.watch(cmd.filePath, () => {
        void this.handleReload(cmd.filePath);
      });
      if (outcome.ok) {
        return ok({ url: outcome.url, watcher });
      }
      return err(outcome.failure);
    }

    return outcome.ok ? ok({ url: outcome.url }) : err(outcome.failure);
  }

  private async openOnce(
    filePath: string,
    openBrowser: boolean,
    fromShell: boolean,
    mode: "tab" | "app-window",
  ): Promise<
    | { readonly ok: true; readonly url: URL }
    | { readonly ok: false; readonly failure: AppFailure; readonly canWatch: boolean }
  > {
    const prepared = await prepareArtifactBundle(this.deps, filePath);
    if (prepared.ok) {
      const { artifact, bundle, permissions } = prepared.value;
      const url = await this.deps.previewHost.publish(artifact, bundle, permissions);
      if (openBrowser) {
        await this.deps.browserLauncher.open(url, mode);
      }
      return { ok: true, url };
    }

    if (prepared.error.kind === "build") {
      const { artifact, buildFailure } = prepared.error;
      const url = await this.deps.previewHost.publishBuildError(artifact, buildFailure);
      if (openBrowser) {
        await this.deps.browserLauncher.open(url, mode);
      }
      return {
        ok: false,
        canWatch: true,
        failure: createFailure("BUILD_FAILED", UI_MESSAGES.BUILD_ERROR_TITLE, {
          details: buildFailure.messages,
        }),
      };
    }

    const { failure } = prepared.error;
    if (fromShell && failure.code !== "CONSENT_REFUSED") {
      const errUrl = await this.deps.previewHost.publishShellError(
        UI_MESSAGES.SHELL_ERROR_TITLE,
        failure.message,
        failure.details,
      );
      if (openBrowser) {
        await this.deps.browserLauncher.open(errUrl, mode);
      }
    }
    return { ok: false, canWatch: false, failure };
  }

  private async handleReload(filePath: string): Promise<void> {
    const prepared = await prepareArtifactBundle(this.deps, filePath);
    if (prepared.ok) {
      const { artifact, bundle, permissions } = prepared.value;
      await this.deps.previewHost.publish(artifact, bundle, permissions);
      this.deps.previewHost.reload(artifact.id);
      return;
    }

    if (prepared.error.kind === "build") {
      const { artifact, buildFailure } = prepared.error;
      await this.deps.previewHost.publishBuildError(artifact, buildFailure);
      this.deps.previewHost.reload(artifact.id);
      return;
    }

    this.deps.logger.warn("Reload skipped after artifact error", {
      code: prepared.error.failure.code,
      message: prepared.error.failure.message,
    });
  }
}
