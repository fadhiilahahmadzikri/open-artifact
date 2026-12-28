# OpenArtifact

Open a single-file React artifact (`.jsx` / `.tsx`) like a document on Windows.

## Requirements
- Windows 11 x64 (or Windows 10 22H2) with Microsoft Edge or another current browser
- For building from source: Bun `1.4.5`, Rust toolchain (`cargo`), and Inno Setup 7 (for the `.exe` installer)

## Development
```powershell
bun install
bun install --cwd=packs/claude --frozen-lockfile --ignore-scripts
bun run verify
bun run build
cargo build --release --manifest-path native/launcher/Cargo.toml
```

## CLI Usage
```powershell
open-artifact -f .\chart.jsx
open-artifact open .\dashboard.tsx --app-window
open-artifact export .\dashboard.tsx -o .\dashboard.html
open-artifact deps list
open-artifact deps reset
open-artifact daemon status
open-artifact daemon stop
open-artifact doctor
```

## Documentation
- `AGENTS.md`: agent rules and security constraints
- `DESIGN.md`: UI direction and WCAG AA token system
- `docs/`: product requirements, architecture, security model, compatibility, and Phase 0 spike results (`docs/spikes.md`)
