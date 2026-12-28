# Product Requirements: OpenArtifact

## 1. Problem
AI tools (Claude, Gemini and others) produce single-file React artifacts (`.jsx` / `.tsx`).
A browser cannot open them: JSX and TypeScript need compiling, imports need resolving and
Tailwind classes need a CSS engine. Today the answer is to scaffold a project by hand.

## 2. Product
A Windows utility that makes an artifact behave like a document: double-click it and it renders.
One installer. No Node.js, no Bun, no editor, no administrator rights.

## 3. Users
| Persona | Need |
|---|---|
| Creator (you) | Preview many artifacts quickly, with reload on save |
| Recipient (a friend) | Install one `.exe`, double-click, see the result |
| Agent user | Call a stable CLI from a terminal or a script |

## 4. Entry points
| Entry | Behaviour |
|---|---|
| Double-click `.jsx` / `.tsx` | Opens, once the user picks OpenArtifact as the default app |
| Right-click → **Open this artifact** | Classic menu (Windows 11: under *Show more options*) |
| Right-click → **Open with** | OpenArtifact is listed |
| Right-click → **Export artifact as HTML** | Writes a self-contained HTML file beside the source |
| `open-artifact -f <path>` | Same as `open-artifact open <path>` |

## 5. Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Open a single `.jsx`/`.tsx` file in the default browser | Must |
| FR-02 | Accept a default export, a single named component, or a self-mounting script | Must |
| FR-03 | Tolerate a UTF-8 BOM and surrounding Markdown code fences | Must |
| FR-04 | Render Tailwind classes offline | Must |
| FR-05 | Ship the core library pack; work offline for artifacts that only use it | Must |
| FR-06 | Offer to install other packages, naming each one and its exact version, before downloading | Must |
| FR-07 | Show readable build and runtime errors in the browser, with a "copy for AI" button | Must |
| FR-08 | Reload when the file changes | Must |
| FR-09 | Export to one self-contained HTML file | Must |
| FR-10 | Shim `window.storage` with per-artifact local storage | Should |
| FR-11 | `doctor` command: versions, pack health, registry entries, port | Should |
| FR-12 | App-window mode (`--app-window`, Edge) | Could |

## 6. Non-functional requirements
These are targets to measure in Phase 0, not measured results.
- Cold open of a core-pack artifact: under 3 s to first render.
- Re-open of an unchanged artifact (cached): under 1 s.
- Zero outbound network traffic unless the user approves an install or enables network.
- The security tests in `tests/security` pass on every build.
- Install and uninstall without administrator rights; uninstall leaves no registry entries.

## 7. Scope
- **v1.0** — FR-01 to FR-11, single-file artifacts, Windows x64.
- **v1.1** — folder artifacts (relative imports inside the folder), Tailwind v3 adapter if golden tests need it.
- **v1.5** — top-level Windows 11 context menu (signed sparse package).
- **Out of scope** — editing, cloud hosting, server-side code, Next.js, macOS/Linux installers.

## 8. Prior art
The idea is not new. Check these before investing, and borrow what works:
- `run-claude-artifact` (npm): CLI that runs and builds artifacts with Vite; needs Node or Docker.
- PreviewKit: a Windows previewer for JSX, Vue and HTML files
  (<https://dev.to/robin_hood_991fffecf68062/stop-creating-a-react-project-just-to-preview-a-jsx-file-5gm6>).
- Glance: a terminal-launched previewer based on Sandpack (<https://github.com/jeshuawoon/glance>).

The intended difference: one installer with no prerequisites, offline by default, and untrusted
files treated as untrusted.

## 9. Success criteria
- A friend with a clean Windows 11 machine goes from installer to rendered artifact unaided.
- At least 9 of 10 real artifacts in `tests/fixtures` render without edits.

## 10. Risks
| Risk | Mitigation |
|---|---|
| A hostile artifact | See `06-security.md` |
| SmartScreen or Smart App Control blocks an unsigned installer | Sign releases (`08`) |
| Artifact libraries drift | Versioned compatibility packs and golden fixtures |
| A Bun upgrade changes behaviour | Exact pin; security tests gate every upgrade |

## 11. Open decisions (defaults in brackets)
1. Will the project be open source? [Yes: allows applying for free code signing]
2. Is Gemini Canvas support required for v1.0? [No: best effort]
