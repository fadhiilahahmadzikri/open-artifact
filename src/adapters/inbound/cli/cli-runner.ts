import type { DaemonControl } from "../../../application/ports/ports";
import type { DoctorUseCase } from "../../../application/use-cases/doctor";
import type { ExportHtmlUseCase } from "../../../application/use-cases/export-html";
import type { ManageDepsUseCase } from "../../../application/use-cases/manage-deps";
import { APP_NAME, CLI_EXIT_CODES } from "../../../shared/constants/cli";
import { CLI_HELP_TEXT } from "../../../shared/constants/messages";
import { exitCodeForFailure } from "../../../shared/errors";
import { parseCliArgs } from "./cli-parser";

export interface CliRunnerDeps {
  readonly appVersion: string;
  readonly daemonClient: DaemonControl;
  readonly exportHtml: ExportHtmlUseCase;
  readonly manageDeps: ManageDepsUseCase;
  readonly doctor: DoctorUseCase;
  readonly startDaemon: () => Promise<void>;
}

export async function runCli(argv: readonly string[], deps: CliRunnerDeps): Promise<number> {
  const parsed = parseCliArgs(argv);
  if (!parsed.ok) {
    console.error(`${parsed.error}\n`);
    console.error(CLI_HELP_TEXT);
    return CLI_EXIT_CODES.USAGE;
  }

  const action = parsed.value;
  switch (action.kind) {
    case "version":
      console.log(`${APP_NAME} ${deps.appVersion}`);
      return CLI_EXIT_CODES.SUCCESS;

    case "help":
      console.log(CLI_HELP_TEXT);
      return CLI_EXIT_CODES.SUCCESS;

    case "internal-daemon":
      await deps.startDaemon();
      return CLI_EXIT_CODES.SUCCESS;

    case "open": {
      const result = await deps.daemonClient.openViaDaemon(action);
      if (result.ok) {
        if (result.url) console.log(result.url);
        return CLI_EXIT_CODES.SUCCESS;
      }
      if (!action.fromShell && result.error) {
        console.error(result.error);
      }
      return result.exitCode;
    }

    case "export": {
      if (action.fromShell) {
        const remote = await deps.daemonClient.exportViaDaemon(action);
        if (remote.ok && remote.outputPath) {
          console.log(remote.outputPath);
          return CLI_EXIT_CODES.SUCCESS;
        }
        return remote.exitCode;
      }
      const result = await deps.exportHtml.execute({
        filePath: action.filePath,
        outputPath: action.outputPath,
        fromShell: false,
      });
      if (result.ok) {
        console.log(result.value.outputPath);
        return CLI_EXIT_CODES.SUCCESS;
      }
      console.error(result.error.message);
      return exitCodeForFailure(result.error.code);
    }

    case "deps-list": {
      const res = await deps.manageDeps.list();
      if (!res.ok) {
        console.error(res.error.message);
        return exitCodeForFailure(res.error.code);
      }
      for (const pkg of res.value) {
        const tag = pkg.isCore ? "core" : "on-demand";
        console.log(`${pkg.name}@${pkg.version} (${tag})`);
      }
      return CLI_EXIT_CODES.SUCCESS;
    }

    case "deps-reset": {
      const res = await deps.manageDeps.reset();
      if (!res.ok) {
        console.error(res.error.message);
        return exitCodeForFailure(res.error.code);
      }
      console.log("Cleared on-demand packages, consent state, and build cache.");
      return CLI_EXIT_CODES.SUCCESS;
    }

    case "daemon-status": {
      const status = await deps.daemonClient.status();
      if (status.running) {
        console.log(`Running (pid=${status.pid}, port=${status.port}, tabs=${status.activeTabs})`);
      } else {
        console.log("Stopped");
      }
      return CLI_EXIT_CODES.SUCCESS;
    }

    case "daemon-stop": {
      const stopped = await deps.daemonClient.stop();
      console.log(stopped ? "Stopped" : "Not running");
      return CLI_EXIT_CODES.SUCCESS;
    }

    case "doctor": {
      const report = await deps.doctor.execute();
      console.log(`App version: ${report.appVersion}`);
      console.log(`Runtime version: ${report.runtimeVersion}`);
      console.log(`Pack path: ${report.packPath}`);
      console.log(`Pack healthy: ${report.packHealthy ? "yes" : "no"}`);
      console.log(`Registry registered: ${report.registryRegistered ? "yes" : "no"}`);
      console.log(
        `Daemon: ${report.daemonRunning ? `running on port ${report.daemonPort}` : "stopped"}`,
      );
      for (const issue of report.issues) {
        console.log(`Issue: ${issue}`);
      }
      return CLI_EXIT_CODES.SUCCESS;
    }
  }
}
