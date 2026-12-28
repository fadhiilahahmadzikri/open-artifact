/** Composition root: the only file that wires adapters to ports. */
import { runCli } from "./adapters/inbound/cli/cli-runner";
import { PreviewServer } from "./adapters/inbound/http/preview-server";
import { BunBundlerAdapter } from "./adapters/outbound/bun-bundler";
import { BunImportScanner } from "./adapters/outbound/bun-import-scanner";
import { BunCryptoHasher } from "./adapters/outbound/crypto-hasher";
import { DaemonClient } from "./adapters/outbound/daemon/daemon-client";
import { DaemonStateStore } from "./adapters/outbound/daemon/daemon-state-store";
import { FsArtifactReader } from "./adapters/outbound/fs-artifact-reader";
import { FsBuildCache, FsPackMetadataReader } from "./adapters/outbound/fs-build-cache";
import { FsFileWatcher } from "./adapters/outbound/fs-watcher";
import { SelfContainedHtmlExporter } from "./adapters/outbound/html-exporter";
import { JsonConsentStore } from "./adapters/outbound/json-consent-store";
import { JsonSettingsStore } from "./adapters/outbound/json-settings-store";
import { FileLogger } from "./adapters/outbound/logger";
import { BunPackageStore } from "./adapters/outbound/package-store/bun-package-store";
import { ServerConsentGate } from "./adapters/outbound/server-consent-gate";
import { FsStagingArea } from "./adapters/outbound/stage-manager";
import { WindowsBrowserLauncher } from "./adapters/outbound/windows-browser-launcher";
import { WindowsDoctorInspector } from "./adapters/outbound/windows-doctor";
import { DoctorUseCase } from "./application/use-cases/doctor";
import { ExportHtmlUseCase } from "./application/use-cases/export-html";
import { ManageDepsUseCase } from "./application/use-cases/manage-deps";
import { OpenArtifactUseCase } from "./application/use-cases/open-artifact";
import { loadErrorRuntimeJs, resolveRuntimeEnvironment } from "./main-config";
import { CORE_PACK_PACKAGES } from "./shared/constants/storage";
import { exitCodeForFailure } from "./shared/errors";

declare const APP_VERSION: string | undefined;
const appVersion = typeof APP_VERSION === "string" ? APP_VERSION : "1.0.0-dev";

async function main(): Promise<void> {
  const { config, runtimeEntry, devScriptEntry } = resolveRuntimeEnvironment(
    appVersion,
    import.meta.dir,
  );
  const logger = new FileLogger(config.logsDir);
  const hasher = new BunCryptoHasher();
  const reader = new FsArtifactReader(hasher);
  const scanner = new BunImportScanner();
  const staging = new FsStagingArea(config, runtimeEntry);
  const bundler = new BunBundlerAdapter();
  const cache = new FsBuildCache(config);
  const packReader = new FsPackMetadataReader(config, hasher);
  const packageStore = new BunPackageStore(config, new Set(CORE_PACK_PACKAGES));
  const consentStore = new JsonConsentStore(config);
  const settingsStore = new JsonSettingsStore(config);
  const browserLauncher = new WindowsBrowserLauncher();
  const fileWatcher = new FsFileWatcher();
  const exporter = new SelfContainedHtmlExporter(config);
  const daemonStateStore = new DaemonStateStore(config);
  const daemonClient = new DaemonClient(config, devScriptEntry);

  const errorRuntimeJs = await loadErrorRuntimeJs(config);
  const controlToken = crypto.randomUUID();
  const activeWatchers: Disposable[] = [];

  let previewServer: PreviewServer;

  const shutdownDaemon = async () => {
    for (const watcher of activeWatchers) {
      watcher[Symbol.dispose]();
    }
    daemonStateStore.remove();
    await previewServer.stop();
    process.exit(0);
  };

  previewServer = new PreviewServer({
    config,
    consentStore,
    settingsStore,
    controlToken,
    errorRuntimeJs,
    waitOnConsentSettlement: true,
    onIdle: () => {
      void shutdownDaemon();
    },
    onPermissionsUpdated: async (id, permissions) => {
      await consentStore.setPermissions(id, permissions);
      previewServer.reload(id);
    },
    controlApi: {
      onOpenRequest: async (req) => {
        const res = await openArtifact.execute(req);
        if (res.ok) {
          if (res.value.watcher) activeWatchers.push(res.value.watcher);
          return { ok: true, exitCode: 0, url: res.value.url.toString() };
        }
        return {
          ok: false,
          exitCode: exitCodeForFailure(res.error.code),
          error: res.error.message,
        };
      },
      onExportRequest: async (req) => {
        const res = await exportHtml.execute(req);
        if (res.ok) {
          return { ok: true, exitCode: 0, outputPath: res.value.outputPath };
        }
        return {
          ok: false,
          exitCode: exitCodeForFailure(res.error.code),
          error: res.error.message,
        };
      },
      onStopRequest: shutdownDaemon,
    },
    logger,
  });

  const consentGate = new ServerConsentGate(previewServer, browserLauncher);

  const openArtifact = new OpenArtifactUseCase({
    appVersion,
    reader,
    scanner,
    hasher,
    packReader,
    staging,
    bundler,
    cache,
    packageStore,
    consentStore,
    consentGate,
    previewHost: previewServer,
    browserLauncher,
    fileWatcher,
    logger,
    onInstallError: (id, message) => previewServer.notifyConsentPipelineError(id, message),
  });

  const exportHtml = new ExportHtmlUseCase({
    appVersion,
    reader,
    scanner,
    hasher,
    packReader,
    staging,
    bundler,
    cache,
    packageStore,
    consentStore,
    consentGate,
    previewHost: previewServer,
    browserLauncher,
    exporter,
    logger,
    onInstallError: (id, message) => previewServer.notifyConsentPipelineError(id, message),
  });

  const manageDeps = new ManageDepsUseCase({ packageStore, consentStore, cache });
  const doctor = new DoctorUseCase({
    inspector: new WindowsDoctorInspector(config, daemonClient),
  });

  const startDaemon = async (): Promise<void> => {
    await previewServer.start();
    await daemonStateStore.write({
      pid: process.pid,
      port: previewServer.getPort(),
      token: controlToken,
      startedAt: new Date().toISOString(),
    });
    process.on("SIGINT", () => void shutdownDaemon());
    process.on("SIGTERM", () => void shutdownDaemon());
    await new Promise(() => {});
  };

  const exitCode = await runCli(process.argv.slice(2), {
    appVersion,
    daemonClient,
    exportHtml,
    manageDeps,
    doctor,
    startDaemon,
  });

  await previewServer.stop();
  process.exit(exitCode);
}

void main();
