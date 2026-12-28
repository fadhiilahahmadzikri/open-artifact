export interface HostRuntimeMeta {
  readonly artifactId: string;
  readonly fileName: string;
  readonly theme: "system" | "light" | "dark";
  readonly allowNetwork: boolean;
  readonly allowEval: boolean;
  readonly isExported: boolean;
  readonly localAiUnavailableMessage: string;
  readonly copyForAiHeader: string;
  readonly sharedStorageNotice: string;
  readonly exportReminderBanner: string;
  readonly emptyRenderHint: string;
  readonly ambiguousExportTitle: string;
  readonly ambiguousExportHint: string;
  readonly permissionsUrl: string;
  readonly eventsRoute: string;
  readonly initialBuildErrors?: readonly string[];
}

export interface ReactComponentInstance {
  props: {
    readonly children?: unknown;
  };
  state: {
    readonly hasError: boolean;
  };
  render(): unknown;
}

export interface ReactRuntime {
  readonly createElement: (
    type: unknown,
    props: Record<string, unknown> | null,
    ...children: unknown[]
  ) => unknown;
  readonly Component: new (props: { readonly children?: unknown }) => ReactComponentInstance;
  readonly createRoot: (container: Element) => { render(element: unknown): void };
}

export interface OverlayErrorState {
  readonly title: string;
  readonly messages: readonly string[];
  readonly dismissible: boolean;
  readonly isAiNotice?: boolean;
}
