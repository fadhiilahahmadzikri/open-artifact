<div align="center">

<img src="assets/banner.jpg" alt="OpenArtifact Banner" width="100%">

# OpenArtifact

Open single-file React artifacts (`.jsx` and `.tsx`) like local documents in your browser on Windows.

![Release](https://img.shields.io/github/v/release/fadhiilahahmadzikri/open-artifact)
![License](https://img.shields.io/github/license/fadhiilahahmadzikri/open-artifact)
![Release Workflow](https://github.com/fadhiilahahmadzikri/open-artifact/actions/workflows/release.yml/badge.svg)
![Bun](https://img.shields.io/badge/Bun-1.4.5-000000?logo=bun&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Launcher-Rust-000000?logo=rust&logoColor=white)

[About](#about) · [Features](#features) · [Architecture](#architecture) · [Quick Start](#quick-start) · [CLI Usage](#cli-usage) · [Testing](#testing-and-quality)

</div>

## About

Single-file React components generated in chat sessions or saved from snippets usually need a temporary project scaffold before they can render in a browser. OpenArtifact runs as a local Windows launcher and preview daemon that bundles `.jsx` and `.tsx` files on demand, enforces a strict package and build jail, and opens them directly as isolated loopback tabs without writing configuration files beside your source artifact.

## Features

- **Windows Explorer integration**: Per-user Inno Setup installer registers `.jsx` and `.tsx` right-click actions, Open With metadata, and PATH access via `open-artifactw.exe` without admin rights.
- **Full-bleed preview canvas**: User artifacts render edge-to-edge without any top wrapper bar. An unobtrusive corner trigger (`Alt+,` toggle) links to a borderless Material Design 3 Settings page (`system` / `light` / `dark` theme and per-artifact network/eval permissions).
- **Tab favicon priority**: Artifacts that export `favicon`/`icon` or inject `<link rel="icon">` keep their own tab icon; the OpenArtifact icon is used only as a fallback.
- **Offline core dependency pack**: Ships pinned `react`, `react-dom`, `@tailwindcss/browser`, `lucide-react`, `recharts`, `chart.js`, `d3`, `papaparse`, `lodash`, and local `shadcn/ui` shims under `packs/claude/`.
- **Build & import security jail**: Bundles inside an isolated staging directory with `macros: false`, `autoloadDotenv: false`, and `autoloadBunfig: false`, rejecting relative, Node, Bun, and URL imports.
- **Interactive consent gate**: Unbundled npm packages trigger a browser approval page on `control.localhost` showing exact pinned versions, npm publish date, and install script status (`--ignore-scripts` and 14-day release-age gate).
- **Live reload & standalone HTML export**: File watcher pushes SSE reload/error updates to the browser tab, and `export` builds an offline single-file `.html` with SHA-256 CSP headers.

## Architecture

OpenArtifact follows Hexagonal Architecture (`domain` -> `application` -> `adapters`) plus an isolated browser host runtime.

```mermaid
flowchart LR
    Launcher["Windows Launcher (native/launcher)"] --> Cli["CLI & Daemon (src/main.ts)"]
    Cli --> OpenUC["OpenArtifactUseCase"]
    OpenUC --> Pipeline["Artifact Pipeline"]
    Pipeline --> Scanner["Import Scanner & Policy"]
    Pipeline --> Pack["BunPackageStore & ServerConsentGate"]
    Pipeline --> Bundler["Stage & BunBundlerAdapter"]
    Bundler --> Server["PreviewServer (127.0.0.1)"]
    Server --> ArtifactHost["Artifact Origin (a-id.localhost)"]
    Server --> ControlHost["Control Origin (control.localhost)"]
    ArtifactHost --> Runtime["Host Runtime (src/runtime/mount.ts)"]
```

| Layer | Location | Responsibility |
|---|---|---|
| Domain | `src/domain/` | Artifact models, BOM/fence normalization, component export detection, specifier & permission policy |
| Application | `src/application/` | Port contracts (`ports.ts`) and use cases (`open-artifact.ts`, `export-html.ts`, `approve-packages.ts`, `manage-deps.ts`, `doctor.ts`) |
| Inbound Adapters | `src/adapters/inbound/` | CLI argument parser/runner, loopback HTTP server (`a-<id>.localhost` vs `control.localhost`), SSE & M3 control pages |
| Outbound Adapters | `src/adapters/outbound/` | Isolated Bun bundler, filesystem staging & cache, npm registry inspector, JSON consent/settings stores, Edge launcher, HTML exporter |
| Host Runtime | `src/runtime/` | Browser mount lifecycle, borderless corner chrome, Shadow DOM error overlay, favicon priority, `window.storage` & AI fallback shims |
| Native Launcher | `native/launcher/` | GUI subsystem Rust wrapper (`open-artifactw.exe`) embedding `.ico` resources and launching CLI with `--from-shell` |
| Shared | `src/shared/` | Config resolution, design tokens, UI messages, HTTP/security constants, `Result` type, error mapping |

**Execution flow**:
1. Double-clicking or running `open-artifact open <file>` forwards the path through the CLI to `OpenArtifactUseCase`.
2. `prepareArtifactBundle` reads and normalizes the artifact, scans specifiers, checks `BunPackageStore`, and opens `ServerConsentGate` if external packages need approval.
3. `FsStagingArea` copies the component into an isolated stage folder, `BunBundlerAdapter` compiles it with `import-jail` and `macros: false`, and `FsBuildCache` stores the output keyed by source, pack/runtime hash, and version.
4. `PreviewServer` binds exclusively to `127.0.0.1` and serves the artifact on `http://a-<id>.localhost:<port>/` with strict CSP, isolated from `control.localhost:<port>`.
5. `FsFileWatcher` triggers incremental rebuilds and SSE reload events on save.

## Project Structure

```
open-artifact/
├── assets/         # Application logo PNG, Windows ICO, and README banner
├── docs/           # Product requirements, architecture, security model, and coding standards
├── installer/      # Per-user Inno Setup 7 script (open-artifact.iss)
├── native/         # Rust GUI launcher (open-artifactw.exe) with embedded PE resources
├── packs/          # Bundled offline core pack, compatibility CSS, and shadcn/ui shims
├── scripts/        # Bundle compilation, third-party notices generator, and release pipeline
├── src/            # Hexagonal TypeScript application, browser host runtime, and entrypoint
└── tests/          # Unit, architecture boundary, security isolation, and integration suites
```

## Tech Stack

- **Runtime & Bundler**: Bun `1.4.5` (TypeScript, compiled Windows binary, `Bun.serve`, `Bun.build`)
- **Language & Quality**: Strict TypeScript, Biome linter/formatter
- **Native Windows Launcher**: Rust (`edition = "2024"`, Windows GUI subsystem, `windres`/`rc.exe` resources)
- **Installer**: Inno Setup 7 (per-user HKCU registry integration & uninstaller)

## Quick Start

### Prerequisites

- Windows 10 22H2 or Windows 11 x64 with Microsoft Edge or a modern Chromium/Gecko browser
- From-source builds: [Bun 1.4.5](https://bun.sh/), Rust toolchain (`cargo` + `windres`/`rc.exe`), and Inno Setup 7

### Build and Run Locally

```powershell
git clone https://github.com/fadhiilahahmadzikri/open-artifact.git
cd open-artifact
bun install
bun install --cwd=packs/claude --frozen-lockfile --ignore-scripts
bun run verify
bun run build
cargo build --release --manifest-path native/launcher/Cargo.toml
```

Build the Windows installer (writes the setup executable under the generated installer output folder):

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/release.ps1
```

### Runtime Environment Variables

| Variable | Required | Description |
|---|---|---|
| `LOCALAPPDATA` | Windows default | Base directory used to resolve `%LOCALAPPDATA%\OpenArtifact` data and `%LOCALAPPDATA%\Programs\OpenArtifact` binaries |
| `OA_DATA_DIR` | No | Overrides the local data directory holding build cache, consent/settings JSON, logs, and daemon state |
| `OA_PACK_DIR` | No | Overrides the offline dependency pack directory (used in development and isolated tests) |

## CLI Usage

```powershell
open-artifact -f .\chart.jsx
open-artifact open .\dashboard.tsx --app-window
open-artifact open .\dashboard.tsx --no-watch --no-browser
open-artifact export .\dashboard.tsx -o .\dashboard.html
open-artifact deps list
open-artifact deps reset
open-artifact daemon status
open-artifact daemon stop
open-artifact doctor
```

- Press `Alt+,` inside an opened artifact tab to toggle the floating corner settings menu.
- Click **Settings** in the corner menu to configure Appearance (`System`, `Light`, `Dark`) and per-artifact network/eval permissions.

## Testing and Quality

```powershell
bun run typecheck
bun run lint
bun run format
bun run verify
bun run notices
```

## License

[MIT](LICENSE) © 2026 Fadhiilah Ahmad Zikri
