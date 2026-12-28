# Architecture

## 1. Style: hexagonal (ports and adapters)
Dependencies point inward: `adapters → application → domain`. Only `src/main.ts` knows every
concrete class. `tests/unit/architecture.test.ts` enforces the rule.

```mermaid
flowchart LR
  subgraph Inbound
    L[Rust launcher] --> CLI
    CLI[CLI adapter]
    HTTP[HTTP adapter]
  end
  subgraph Core
    UC[Use cases] --> D[Domain rules]
    UC --> P[Ports]
  end
  CLI --> UC
  HTTP --> UC
  P -.implemented by.-> B[Bun bundler]
  P -.-> I[Bun package store]
  P -.-> S[Preview server]
  P -.-> W[Browser and file watcher]
```

## 2. Folder structure
```
open-artifact/
├── AGENTS.md                 # start here (AI agent instructions)
├── docs/                     # this specification
├── src/
│   ├── main.ts               # composition root
│   ├── domain/               # pure rules: no I/O, no Bun or Node APIs
│   │   ├── artifact/         # identity, source normalisation, entry detection
│   │   ├── dependency/       # package candidates, install planning
│   │   └── policy/           # import-policy.ts (implemented)
│   ├── application/
│   │   ├── ports/            # interfaces only
│   │   └── use-cases/        # open-artifact, export-html, approve-packages, doctor
│   ├── adapters/
│   │   ├── inbound/cli/      # arguments → use case → exit code
│   │   ├── inbound/http/     # routes, SSE reload, consent page
│   │   └── outbound/         # bun-bundler.ts (implemented), package store, cache,
│   │                         # browser launcher, watcher, settings
│   ├── runtime/              # browser code: mount, error overlay, storage shim
│   └── shared/               # Result, error codes, logger interface
├── packs/claude/             # compatibility pack: lockfile, shims, CSS
├── native/launcher/          # tiny Rust GUI-subsystem launcher
├── installer/                # Inno Setup script
├── scripts/                  # setup, compile, release
└── tests/{unit,integration,security,fixtures}
```

## 3. Runtime data
```
%LOCALAPPDATA%\Programs\OpenArtifact\   open-artifact.exe, open-artifactw.exe
%LOCALAPPDATA%\OpenArtifact\
├── packs\claude\             package.json, bun.lock, node_modules, shims, host
│   └── stage\<id>\           main.tsx (generated) + user\artifact.tsx (copy)
├── cache\<buildKey>\         app.js, app.css
├── daemon.json               port, pid, control token
├── consent.json
└── logs\
```
The staging folder sits inside the pack so normal module resolution finds `node_modules`.
The artifact is **copied** there, so a `tsconfig.json`, `package.json`, `bunfig.toml` or
`node_modules` beside the original has no influence.

## 4. Open flow
1. Read the file (limit 2 MiB), strip BOM and code fences.
2. `id` = hash of the absolute path. `buildKey` = hash of source + pack lockfile + app version.
3. Scan imports (`Bun.Transpiler.scanImports`). Reject forbidden specifiers early.
4. Missing packages → consent page → pinned install.
5. Stage, then bundle (skip if cached).
6. Publish to the preview server and open the browser.
7. Watch the source; on change repeat from step 1 and push a reload over SSE.

Generated `main.tsx` imports `./user/artifact.tsx` as a namespace and passes it to `mount()`,
which picks the default export, else the only PascalCase export, else assumes self-mounting.

## 5. Process model
One background daemon serves all open artifacts. A CLI call starts it if needed, sends it a
request with the token from `daemon.json`, and exits. The daemon stops after 10 minutes with no
connected tab. If `daemon.json` points to a dead process, replace it.

## 6. CLI contract
```
open-artifact -f <file>                       alias of open
open-artifact open <file> [--app-window] [--no-watch] [--no-browser]
open-artifact export <file> [-o <out.html>]
open-artifact deps list | reset
open-artifact daemon status | stop
open-artifact doctor
open-artifact --version | --help
```
| Exit | Meaning |
|---|---|
| 0 | Success |
| 1 | Unexpected error |
| 2 | Wrong usage |
| 3 | File missing, unsupported or too large |
| 4 | Build failed |
| 5 | Consent refused |
| 6 | Install failed |

With `--from-shell` there is no console, so every failure is shown in the browser and logged.
