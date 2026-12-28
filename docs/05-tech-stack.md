# Tech Stack and Prerequisites

Researched 28 December 2026.

## 1. Stack
| Layer | Choice | Why | Rejected |
|---|---|---|---|
| Language | TypeScript, strict | One language for CLI, server and browser | — |
| Runtime, bundler, package manager, tests | **Bun 1.4.5** | One tool; compiles to `.exe`; the exe can act as `bun` for installs | Node + Vite (more parts to ship); Deno |
| Lint and format | Biome 2.6.11 | One fast tool | ESLint + Prettier |
| UI | System browser | Nothing to ship, user's own zoom and devtools | Electron (ships Chromium); Tauri (still needs the bundler beside it) |
| Styling | `@tailwindcss/browser` 4.3.5 + v3 compat CSS | Offline, handles classes built at runtime, comes from the lockfile | CDN script (online, unpinned) |
| Launcher | Rust, standard library only | No console flash on double-click | Second Bun exe (~110 MiB again) |
| Installer | Inno Setup 7.1 | Simple per-user installer, one `.exe` | WiX/MSI (heavier); NSIS |
| CI | GitHub Actions, `windows-latest` | Windows metadata and installer need Windows | Cross-building releases |

## 2. Why Bun 1.4.5 and not 1.5.0
1.5.0 was released on 18 December 2026, ten days before this document. It changes build and
serve defaults and replaces the Windows event loop (libuv → a new Rust implementation). Start on
1.4.5 and upgrade to a later 1.5 patch once the security and golden tests pass on it.
Release notes: <https://bun.com/blog/bun-v1.5>

Do **not** use `bun compile` (ahead-of-time) or `--trim`: both remove the `bun` command line, so
`BUN_BE_BUN=1` would stop working. Use `bun build --compile`.
Docs: <https://bun.com/docs/compiler/executables>

## 3. On-demand dependencies
Bun's implicit auto-install is **not** used. The app installs explicitly, by running its own
executable as Bun inside the pack folder:
```
BUN_BE_BUN=1 open-artifact.exe add <name>@<version> --exact --ignore-scripts --minimum-release-age 1209600
```
Versions for on-demand packages come from `packs/claude/on-demand.json`. A package not listed
there resolves to the newest version at least 14 days old, shown to the user before install.

## 4. Verified in a Linux sandbox with Bun 1.4.5
| Check | Result |
|---|---|
| `Bun.build()` with a macro import, default options | **Runs artifact code on the host** |
| Same under `bun --no-macros script.ts` | **Still runs** |
| `macros: false` in `Bun.build()` | Refused, including an escaped attribute |
| Compiled exe without autoload flags, hostile `bunfig.toml` in the working folder | **Preload runs** |
| Compiled exe with autoload disabled | Not loaded |
| `pkg/../../secret.txt` import with a path-prefix jail | **File leaks** for packages without `exports` |
| Deny-by-default import policy | All attacks in `tests/security` refused |
| `Bun.build()` inside a compiled exe | Works |
| `BUN_BE_BUN=1 ... add` with pinned flags | Works |
| Cross-compiled Windows exe (trivial program) | About 110 MiB |
| Core pack without the Tailwind runtime, on disk | About 67 MB (68 MB with it) |
| Same plus TensorFlow, mathjs, mammoth, three, tone | About 439 MB (TensorFlow ≈ 272 MB) |

**Not verified:** anything that needs Windows or a browser. That covers the launcher build, the
installer and PowerShell scripts, registry behaviour, `*.localhost` origins, Tailwind under the
CSP and visual rendering. Phase 0 closes these.

## 5. Developer prerequisites
- Windows 11 x64, winget
- Git, PowerShell 7
- Bun 1.4.5
- Rust stable (MSVC) and Visual Studio Build Tools with the C++ workload
- Inno Setup 7.1 (commercial use: buy a licence, <https://jrsoftware.org/isdl.php>)

All of these: `powershell -ExecutionPolicy Bypass -File scripts\setup-dev.ps1`
After installing Rust, pin the toolchain version in `rust-toolchain.toml`.

## 6. End-user prerequisites
Windows 11 x64 (Windows 10 22H2 best effort) and a current browser such as Edge. Nothing else.
