import type { Artifact, ArtifactId, BuildKey } from "../../domain/artifact/artifact";
import type {
  ConsentDecision,
  InstalledPackage,
  PackageCandidate,
} from "../../domain/dependency/dependency";
import type { ArtifactPermissions } from "../../domain/policy/artifact-permissions";
import type { Result } from "../../shared/result";

export interface Bundle {
  readonly js: string;
  readonly css: string;
}

export interface BuildFailure {
  readonly messages: readonly string[];
}

export interface StagedArtifact {
  readonly artifact: Artifact;
  readonly entryPath: string;
  readonly userDir: string;
  readonly shimsDir: string;
}

export interface ExportHtmlInput {
  readonly artifact: Artifact;
  readonly bundle: Bundle;
  readonly outputPath: string;
  readonly permissions: ArtifactPermissions;
}

export interface DoctorReport {
  readonly appVersion: string;
  readonly runtimeVersion: string;
  readonly packHealthy: boolean;
  readonly packPath: string;
  readonly registryRegistered: boolean;
  readonly daemonRunning: boolean;
  readonly daemonPort: number | null;
  readonly issues: readonly string[];
}

export interface ContentHasher {
  hash(value: string): string;
}

export interface PackMetadataReader {
  readPackLockHash(): Promise<string>;
}

export type ArtifactReadError = "not-found" | "unsupported" | "too-large";

export interface ArtifactReader {
  read(path: string): Promise<Result<Artifact, ArtifactReadError>>;
}

export interface ImportScanner {
  scan(artifact: Artifact): readonly string[];
}

export interface StagingArea {
  stage(artifact: Artifact): Promise<Result<StagedArtifact, string>>;
  cleanup(id: ArtifactId): Promise<void>;
}

export interface Bundler {
  bundle(staged: StagedArtifact): Promise<Result<Bundle, BuildFailure>>;
}

export interface BuildCache {
  get(key: BuildKey): Promise<Bundle | null>;
  set(key: BuildKey, bundle: Bundle): Promise<void>;
  clear(): Promise<void>;
}

export interface PackageStore {
  missing(names: readonly string[]): Promise<readonly string[]>;
  inspect(names: readonly string[]): Promise<Result<readonly PackageCandidate[], string>>;
  install(approved: readonly PackageCandidate[]): Promise<Result<void, string>>;
  listInstalled(): Promise<readonly InstalledPackage[]>;
  resetOnDemand(): Promise<Result<void, string>>;
}

export interface ConsentStore {
  getApprovedPackages(id: ArtifactId): Promise<readonly string[]>;
  recordApprovedPackages(id: ArtifactId, names: readonly string[]): Promise<void>;
  getPermissions(id: ArtifactId): Promise<ArtifactPermissions>;
  setPermissions(id: ArtifactId, permissions: ArtifactPermissions): Promise<void>;
  resetAll(): Promise<void>;
}

export interface ConsentGate {
  ask(artifact: Artifact, candidates: readonly PackageCandidate[]): Promise<ConsentDecision>;
}

export interface PreviewHost {
  publish(artifact: Artifact, bundle: Bundle, permissions: ArtifactPermissions): Promise<URL>;
  publishBuildError(artifact: Artifact, failure: BuildFailure): Promise<URL>;
  publishShellError(title: string, message: string, details?: readonly string[]): Promise<URL>;
  reload(id: ArtifactId): void;
}

export interface BrowserLauncher {
  open(url: URL, mode: "tab" | "app-window"): Promise<void>;
}

export interface FileWatcher {
  watch(path: string, onChange: () => void): Disposable;
}

export interface HtmlExporter {
  exportToFile(input: ExportHtmlInput): Promise<Result<string, string>>;
}

export type ThemeMode = "system" | "light" | "dark";

export interface SettingsStore {
  getTheme(): Promise<ThemeMode>;
  setTheme(theme: ThemeMode): Promise<void>;
}

export interface DoctorInspector {
  inspect(): Promise<DoctorReport>;
}

export interface ConsentPromptHandle {
  readonly requestId: string;
  readonly decisionPromise: Promise<ConsentDecision>;
  resolve(decision: ConsentDecision): void;
}

export interface ConsentPromptHost {
  start(): Promise<void>;
  createConsentPrompt(
    artifact: Artifact,
    candidates: readonly PackageCandidate[],
  ): ConsentPromptHandle;
  getControlUrl(pathWithQuery: string): URL;
}

export interface DaemonStatusInfo {
  readonly running: boolean;
  readonly pid: number | null;
  readonly port: number | null;
  readonly activeTabs: number;
}

export interface DaemonOpenPayload {
  readonly filePath: string;
  readonly appWindow: boolean;
  readonly watch: boolean;
  readonly openBrowser: boolean;
  readonly fromShell: boolean;
}

export interface DaemonOpenResult {
  readonly ok: boolean;
  readonly exitCode: number;
  readonly url?: string;
  readonly error?: string;
}

export interface DaemonExportPayload {
  readonly filePath: string;
  readonly outputPath?: string;
  readonly fromShell: boolean;
}

export interface DaemonExportResult {
  readonly ok: boolean;
  readonly exitCode: number;
  readonly outputPath?: string;
  readonly error?: string;
}

export interface DaemonControl {
  status(): Promise<DaemonStatusInfo>;
  openViaDaemon(payload: DaemonOpenPayload): Promise<DaemonOpenResult>;
  exportViaDaemon(payload: DaemonExportPayload): Promise<DaemonExportResult>;
  stop(): Promise<boolean>;
}
