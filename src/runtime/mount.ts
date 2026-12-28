import { resolveEntryExport } from "../domain/artifact/entry-detection";
import { RUNTIME_MOUNT_ROOT_ID } from "../shared/constants/artifact";
import { UI_MESSAGES } from "../shared/constants/messages";
import { installAiShim, LocalAiUnavailableError } from "./ai-shim";
import { installArtifactFavicon, installFallbackFaviconOnly } from "./favicon-manager";
import { createHostChrome, type HostChromeController } from "./host-chrome";
import { installStorageShim } from "./storage-shim";
import type { HostRuntimeMeta, ReactRuntime } from "./types";

const META_SCRIPT_ID = "__oa_meta__";

function readHostMeta(): HostRuntimeMeta {
  const el = document.getElementById(META_SCRIPT_ID);
  if (!el?.textContent) {
    return {
      artifactId: "default",
      fileName: "artifact.tsx",
      theme: "system",
      allowNetwork: false,
      allowEval: false,
      isExported: false,
      localAiUnavailableMessage: UI_MESSAGES.LOCAL_AI_UNAVAILABLE,
      copyForAiHeader: UI_MESSAGES.COPY_FOR_AI_PROMPT_HEADER,
      sharedStorageNotice: UI_MESSAGES.SHARED_STORAGE_LOCAL_NOTICE,
      exportReminderBanner: UI_MESSAGES.EXPORT_REMINDER_BANNER,
      emptyRenderHint: UI_MESSAGES.EMPTY_RENDER_HINT,
      ambiguousExportTitle: UI_MESSAGES.AMBIGUOUS_EXPORT_TITLE,
      ambiguousExportHint: UI_MESSAGES.AMBIGUOUS_EXPORT_HINT,
      permissionsUrl: "",
      eventsRoute: "/_oa/events",
    };
  }
  return JSON.parse(el.textContent) as HostRuntimeMeta;
}

function attachGlobalErrorHandlers(
  chrome: HostChromeController,
  meta: HostRuntimeMeta,
  markErrored: () => void,
): void {
  const surface = (errorValue: unknown, fallbackMessage: string) => {
    markErrored();
    const isAi = errorValue instanceof LocalAiUnavailableError;
    const message =
      errorValue instanceof Error
        ? `${errorValue.name}: ${errorValue.message}${errorValue.stack ? `\n${errorValue.stack}` : ""}`
        : fallbackMessage;
    chrome.showError({
      title: isAi ? meta.localAiUnavailableMessage : UI_MESSAGES.RUNTIME_ERROR_TITLE,
      messages: [message],
      dismissible: true,
      isAiNotice: isAi,
    });
  };

  window.addEventListener("error", (event) => {
    surface(event.error, event.message || "Uncaught runtime error");
  });

  window.addEventListener("unhandledrejection", (event) => {
    surface(event.reason, String(event.reason));
  });
}

function createErrorBoundaryClass(
  react: ReactRuntime,
  onCaught: (error: Error, info: string) => void,
) {
  return class ArtifactErrorBoundary extends react.Component {
    static getDerivedStateFromError(): { hasError: boolean } {
      return { hasError: true };
    }

    constructor(props: { readonly children?: unknown }) {
      super(props);
      this.state = { hasError: false };
    }

    componentDidCatch(error: Error, info: { componentStack?: string }): void {
      onCaught(error, info.componentStack ?? "");
    }

    override render(): unknown {
      if (this.state.hasError) return null;
      return this.props.children;
    }
  };
}

export interface HostRuntimeState {
  readonly meta: HostRuntimeMeta;
  readonly chrome: HostChromeController;
  readonly hasRuntimeError: () => boolean;
  readonly markRuntimeError: () => void;
}

let activeRuntime: HostRuntimeState | null = null;

export function initHostRuntime(): HostRuntimeState {
  if (activeRuntime) return activeRuntime;
  const meta = readHostMeta();
  const chrome = createHostChrome(meta);
  let sawError = false;

  installStorageShim(meta.artifactId, () => {
    chrome.showNotice(meta.sharedStorageNotice);
  });

  installAiShim(meta.allowNetwork, meta.localAiUnavailableMessage, () => {
    chrome.showNotice(meta.localAiUnavailableMessage);
  });

  attachGlobalErrorHandlers(chrome, meta, () => {
    sawError = true;
  });

  activeRuntime = {
    meta,
    chrome,
    hasRuntimeError: () => sawError,
    markRuntimeError: () => {
      sawError = true;
    },
  };
  return activeRuntime;
}

export function bootArtifact(moduleExports: Record<string, unknown>, react: ReactRuntime): void {
  const runtime = initHostRuntime();
  const { meta, chrome } = runtime;

  installArtifactFavicon(moduleExports, meta.allowNetwork);

  const rootElement = document.getElementById(RUNTIME_MOUNT_ROOT_ID);
  if (!rootElement) return;

  const resolution = resolveEntryExport(moduleExports);
  if (resolution.kind === "ambiguous") {
    chrome.showError({
      title: meta.ambiguousExportTitle,
      messages: [meta.ambiguousExportHint, `Exports found: ${resolution.candidates.join(", ")}`],
      dismissible: false,
    });
    return;
  }

  if (resolution.kind === "self-mount") {
    window.setTimeout(() => {
      if (!runtime.hasRuntimeError() && rootElement.childNodes.length === 0) {
        chrome.showNotice(meta.emptyRenderHint);
      }
    }, 150);
    return;
  }

  const ErrorBoundary = createErrorBoundaryClass(react, (error, componentStack) => {
    runtime.markRuntimeError();
    const isAi = error instanceof LocalAiUnavailableError;
    chrome.showError({
      title: isAi ? meta.localAiUnavailableMessage : UI_MESSAGES.RUNTIME_ERROR_TITLE,
      messages: [`${error.name}: ${error.message}`, componentStack].filter(Boolean),
      dismissible: true,
      isAiNotice: isAi,
    });
  });

  const child = react.createElement(resolution.component, null);
  const wrapped = react.createElement(ErrorBoundary, null, child);
  react.createRoot(rootElement).render(wrapped);
}

export function bootErrorOnly(): void {
  const meta = readHostMeta();
  installFallbackFaviconOnly();
  const chrome = createHostChrome(meta);
  chrome.showError({
    title: UI_MESSAGES.BUILD_ERROR_TITLE,
    messages: meta.initialBuildErrors ?? ["Build failed with no details."],
    dismissible: false,
  });
}

if (
  typeof document !== "undefined" &&
  document.currentScript?.getAttribute("data-error-only") === "true"
) {
  bootErrorOnly();
}
