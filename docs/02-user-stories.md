# User Stories

Each story is done when its criteria are covered by an automated test or a written manual check.

## Epic A: Open
**A1.** As a recipient, I want to double-click an artifact so that I see it without any setup.
- Given OpenArtifact is the default app, when I double-click `dashboard.tsx`,
  then a browser tab renders it and no console window appears.

**A2.** As a creator, I want "Open this artifact" in the right-click menu.
- Given the option was ticked at install, when I use it on a `.jsx` file, then the file opens.

**A3.** As a terminal user, I want `open-artifact -f .\chart.jsx`.
- Relative paths, spaces and non-ASCII characters in paths work.
- A missing file exits with code 3 and a one-line message.

**A4.** As a creator, I want the page to reload when I save.
- When the file changes and builds, the tab reloads. When it fails to build, the tab shows the
  error and recovers on the next good save.

## Epic B: Dependencies
**B1.** As a recipient, I want common libraries to work offline.
- With networking disabled, every fixture that uses only the core pack renders.

**B2.** As a user, I want to approve downloads.
- Given an artifact imports `three`, when I open it, then I see the name, version, publish date
  and whether it has install scripts, and nothing is downloaded until I approve.
- If I refuse, nothing is installed and the page says what is missing.

## Epic C: Understand failures
**C1.** As a non-developer, I want errors in plain language.
- A syntax error shows file, line and code frame.
- "Copy for AI" copies the error plus a short prompt asking for a fixed file.

**C2.** As a user, I want to know when an artifact needs something unavailable.
- Calls to `window.claude.complete` or the Anthropic API show "This artifact needs an online AI
  service that is not available locally", not a blank page.

## Epic D: Share
**D1.** As a creator, I want to export HTML so a friend can open it with nothing installed.
- The exported file renders from `file://` with networking disabled.

## Epic E: Trust and lifecycle
**E1.** As a user, I want a file from a stranger to be unable to read my files or run programs.
- Every test in `tests/security` passes.

**E2.** As a user, I want a clean uninstall.
- Files, verbs, file associations, the PATH entry and local data are removed.
