# Phase 0 Windows Spikes

Executed on Windows 11 x64 (`Bun 1.4.5`, `Cargo 1.98.0` / `rustc 1.98.0` with `stable-x86_64-pc-windows-gnu`, `Microsoft Edge`).
Note: Google Chrome and Inno Setup 7 (`ISCC.exe`) are not installed on this machine.

## Results

| Spike | Command / Method | Observed Result | Status |
|---|---|---|---|
| Security & architecture suite | `bun run verify` | `typecheck`: 0 errors in 10 files. `lint`: 13 files clean. `bun test`: 10 pass, 0 fail (all macro and path-traversal attacks blocked). | PASS |
| Compiled exe ignores hostile `bunfig.toml` and `.env` | `bun run build` (`dist/open-artifact.exe`, 115,369,472 bytes), then ran from temp dir with `bunfig.toml` preload and `.env` | Exited `0`, printed scaffold banner, canary file was NOT created (`pwnedFileExists: false`). | PASS |
| `BUN_BE_BUN=1` pinned package install | `BUN_BE_BUN=1 dist/open-artifact.exe add clsx@2.1.1 --exact --ignore-scripts --minimum-release-age 1209600` in temp pack dir | Exited `0`, installed `clsx@2.1.1` in `60.00ms` into temp `node_modules`. | PASS |
| Staging bundle from `packs/claude` | Staged `stage/<id>/main.tsx` + `user/artifact.tsx` importing `react`, `lucide-react`, `@/lib/utils`; ran `bundleArtifact()` | `ok: true`, produced `157,494` bytes JS, `0` errors. | PASS |
| `*.localhost` loopback resolution in Edge | `Bun.serve` on `127.0.0.1:0` accessed via `http://a-spike.localhost:<port>/` and `http://control.localhost:<port>/` in headless Edge | Both origins connected to loopback (`origin: "http://a-spike.localhost:<port>"`, control `Host` verified). Chrome not installed locally. | PASS (Edge) |
| `@tailwindcss/browser` 4.3.5 + `compat.css` under CSP | Served with `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; ...` in headless Edge | Computed `bg-blue-600 text-white p-4` (`oklch(0.546 0.245 262.881)`, `rgb(255, 255, 255)`, `16px`), 1 `<style>` element, `violations: []`. | PASS |
| Rust launcher (`open-artifactw.exe`) | `cargo build --release` (`316,416` bytes) + tested forwarding with real exe and spy binary | Built cleanly (`gnu` toolchain). Forwarded `["export", "--from-shell", "--", "C:\\temp\\my artifact.tsx"]` with `cwd` locked to `app_dir`. | PASS |

## Notes and Unverified Surfaces
- `rust-toolchain.toml` was intentionally not pinned to `-gnu` because `.github/workflows/release.yml` builds on `windows-latest` with default MSVC.
- Google Chrome `*.localhost` routing was not tested locally (Edge Chromium verified).
- Inno Setup 7 (`ISCC.exe`) is not installed locally; installer `.exe` compilation remains unverified locally.
