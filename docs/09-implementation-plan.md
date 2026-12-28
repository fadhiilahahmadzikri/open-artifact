# Implementation Plan

Finish a phase and pass its gate before starting the next.

| Phase | Deliverable | Gate |
|---|---|---|
| **0. Windows spikes** | Prove on Windows: security tests; compiled exe ignores a hostile `bunfig.toml`; `BUN_BE_BUN` install; bundling from the stage folder; `*.localhost` in Edge and Chrome; Tailwind runtime under the CSP; launcher builds and starts the CLI without a window | Results written to `docs/spikes.md`; any failure raised with the owner |
| **1. Core** | Domain rules and use cases, test-first, with fake adapters | Unit tests green; architecture test green |
| **2. Build pipeline** | Reader, staging, scanner, bundler, cache, package store | Security tests green; core fixtures build offline |
| **3. Preview** | Server, origins, CSP, mount, error overlay, storage shim, consent page | Stories B and C pass |
| **4. CLI** | Commands, daemon, watch, export, doctor | Stories A3, A4 and D1 pass |
| **5. Windows** | Launcher, shims, installer, verbs | Stories A1, A2 and E2 pass on a clean VM |
| **6. Release** | Signing, CI, notices, user README | Checklist in `08` complete |

Later: v1.1 folder artifacts; v1.5 Windows 11 top-level menu.
