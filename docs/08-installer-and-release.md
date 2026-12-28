# Installer and Release

## 1. What the user gets
`OpenArtifact-Setup-<version>.exe`: per user, no admin prompt. It installs both executables and
the core pack, registers the file type, and optionally adds the context-menu verbs and PATH entry.
Script: `installer/open-artifact.iss`. Build: `scripts\release.ps1`.

## 2. Windows limits (design around them)
- **Windows 11 menu.** A registry verb appears under *Show more options* (or Shift+right-click).
  A top-level entry needs an `IExplorerCommand` DLL plus a sparse MSIX package signed by a trusted
  certificate. Planned for v1.5.
  <https://learn.microsoft.com/en-my/WINDOWS/APPS/desktop/modernize/integrate-packaged-app-with-file-explorer>
- **Default app.** An installer cannot take over a file type the user or another app already owns.
  The user picks OpenArtifact once with *Open with → Always*. Adobe tools also use `.jsx`.

## 3. Code signing
| Option | Cost | Note |
|---|---|---|
| Unsigned | Free | SmartScreen warns; Smart App Control may block |
| SignPath Foundation | Free | Qualifying open-source projects only |
| OV certificate from a CA | About USD 150–300 per year | Available worldwide |
| Azure Artifact Signing | Paid | Individuals: USA and Canada only, so not available from Indonesia |

No option gives instant SmartScreen reputation; it builds with downloads.
<https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options>

Sign both executables before packaging and the installer after.

## 4. Release checklist
1. `bun run verify` is green on Windows.
2. Version bumped in `package.json` and `native/launcher/Cargo.toml`.
3. Tag `vX.Y.Z`; CI builds and publishes.
4. On a clean Windows VM: install, double-click, both verbs, CLI, offline fixture, upgrade over
   the previous version, uninstall.
5. Publish SHA-256 and `THIRD_PARTY_NOTICES` (generate from the pack lockfile).
