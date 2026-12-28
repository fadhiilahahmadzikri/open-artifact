# OpenArtifact Design Direction

Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

## Product Identity
OpenArtifact is a calm, system-adaptive Windows utility for inspecting and previewing single-file React artifacts. Its chrome must recede behind the rendered artifact during normal viewing while becoming unmistakable, scannable, and trustworthy when asking for package install consent or explaining a build or runtime failure.

## Brand & Assets
- Logo: `assets/logo.png` (document outline, React atom, and cursor mark supplied by product owner) plus `assets/open-artifact.ico` for Windows binaries, file associations, and installer. Rendered at 20px inside a 24x24 `#1B1D22` rounded badge so white strokes stay legible in both Light and Dark mode.
- Wordmark: plain text `OpenArtifact` paired with the logo badge.
- Identity motif: a 2px top cobalt accent rule on control cards (`consent`, `--from-shell` error view) and a single compact document strip on artifact previews.

## Color System (Verified WCAG AA)
Core neutrals + 1 deliberate cobalt accent (`#1D4ED8` fill / `#93C5FD` dark interactive link), plus semantic status tokens paired with explicit text labels (never color alone).

```css
:root {
  color-scheme: light dark;
  --oa-bg: #F7F6F3;
  --oa-surface: #FFFFFF;
  --oa-surface-subtle: #EFECE6;
  --oa-divider: #D6D2C9;
  --oa-border-control: #736E66;
  --oa-text: #1A1917;
  --oa-text-muted: #57534E;
  --oa-accent: #1D4ED8;
  --oa-accent-hover: #1E40AF;
  --oa-accent-text: #1D4ED8;
  --oa-on-accent: #FFFFFF;
  --oa-danger: #991B1B;
  --oa-danger-solid: #B91C1C;
  --oa-danger-bg: #FEF2F2;
  --oa-warn: #92400E;
  --oa-warn-bg: #FEF3C7;
  --oa-ok: #166534;
  --oa-ok-bg: #DCFCE7;
  --oa-radius-sm: 4px;
  --oa-radius-md: 6px;
  --oa-radius-lg: 8px;
  --oa-font-sans: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif;
  --oa-font-mono: "Cascadia Mono", "Consolas", ui-monospace, monospace;
}

@media (prefers-color-scheme: dark) {
  :root[data-theme="system"] {
    --oa-bg: #131417;
    --oa-surface: #1B1D22;
    --oa-surface-subtle: #23262D;
    --oa-divider: #2E323B;
    --oa-border-control: #6B7280;
    --oa-text: #F1F3F5;
    --oa-text-muted: #B4BAC6;
    --oa-accent: #1D4ED8;
    --oa-accent-hover: #2563EB;
    --oa-accent-text: #93C5FD;
    --oa-on-accent: #FFFFFF;
    --oa-danger: #FCA5A5;
    --oa-danger-solid: #B91C1C;
    --oa-danger-bg: #3B1214;
    --oa-warn: #FCD34D;
    --oa-warn-bg: #332408;
    --oa-ok: #86EFAC;
    --oa-ok-bg: #0F2E1A;
  }
}

:root[data-theme="dark"] {
  --oa-bg: #131417;
  --oa-surface: #1B1D22;
  --oa-surface-subtle: #23262D;
  --oa-divider: #2E323B;
  --oa-border-control: #6B7280;
  --oa-text: #F1F3F5;
  --oa-text-muted: #B4BAC6;
  --oa-accent: #1D4ED8;
  --oa-accent-hover: #2563EB;
  --oa-accent-text: #93C5FD;
  --oa-on-accent: #FFFFFF;
  --oa-danger: #FCA5A5;
  --oa-danger-solid: #B91C1C;
  --oa-danger-bg: #3B1214;
  --oa-warn: #FCD34D;
  --oa-warn-bg: #332408;
  --oa-ok: #86EFAC;
  --oa-ok-bg: #0F2E1A;
}
```

## Typography & Hierarchy
- UI sans (`Segoe UI Variable`, `Segoe UI`): matches native Windows 11 desktop dialogs and requires zero external network requests.
- Monospace (`Cascadia Mono`, `Consolas`): restricted strictly to file paths, package specs (`name@version`), and error code frames so users separate prose from machine identifiers at a glance.
- Scale: compact 13px-14px utility bar, 18px-22px control page headings, 14px-15px body copy, 13px code frames.

## Layout & Surface Architecture
- **Host document bar** (artifact origin): sticky 40px strip inside an isolated Shadow DOM container (`open-artifact-chrome`) showing the "Local artifact" notice, artifact filename, theme toggle (`System` / `Light` / `Dark`), and a collapsible Permissions panel (`Allow network`, `Allow eval`). Isolated via Shadow DOM so artifact Tailwind/CSS rules cannot alter host controls or contrast.
- **Error overlay** (artifact origin): full-readability panel inside the host Shadow DOM showing error category, file/line, monospace code frame, plain-language guidance (including the local-AI notice), and a primary "Copy for AI" action button plus automatic recovery on next good save.
- **Consent & shell error pages** (control origin): centered single-column document (`max-width: 680px`) with the 2px cobalt top bar, explicit package metadata table (`Name`, `Exact version`, `Published`, `Install scripts`), clear primary/secondary action buttons, explicit loading/empty/error states, and theme toggle synced across control surfaces.

## Interaction & Motion
- `MOTION 1`: 120ms ease hover/focus transitions on buttons and disclosures, suppressed under `@media (prefers-reduced-motion: reduce)`.
- Keyboard: full Tab order, 2px solid focus outline with 2px offset in `--oa-accent-text`, Escape closes disclosures/panels, minimum 44px touch/click height on all buttons and interactive rows on narrow viewports.
