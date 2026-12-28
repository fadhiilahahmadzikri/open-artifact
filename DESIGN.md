# OpenArtifact Design Direction

Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

## Product Identity
OpenArtifact opens local React artifacts full-bleed with zero framing chrome. During artifact viewing, the document renders edge-to-edge without any top navbar, border, or wrapper box. Controls live in a dedicated Google Material Design 3 (M3) Settings surface, reachable via an unobtrusive borderless corner trigger (`Alt+,`).

## Brand & Assets
- Logo: `assets/logo.png` (document outline, React atom, and cursor mark) plus `assets/open-artifact.ico` for Windows binaries, file associations, and installer.
- Tab icon priority: artifact pages prioritize the artifact's own exported or injected `<link rel="icon">` first and fall back to OpenArtifact's icon only when none is present. Control pages (`consent`, `settings`, `error`) always use OpenArtifact's icon inside a 24x24 `#1E1F20` badge beside the `OpenArtifact` wordmark.

## Color System (Google M3 Tonal Surfaces, Zero Borders, Verified WCAG AA)
Hierarchy comes from layered M3 tonal surface steps rather than 1px borders.

```css
:root {
  color-scheme: light dark;
  --oa-bg: #F8F9FA;
  --oa-surface: #FFFFFF;
  --oa-surface-low: #F1F3F4;
  --oa-surface-high: #E8EAED;
  --oa-text: #1F1F1F;
  --oa-text-muted: #444746;
  --oa-accent: #0B57D0;
  --oa-accent-hover: #0842A0;
  --oa-on-accent: #FFFFFF;
  --oa-tonal-bg: #D3E3FD;
  --oa-tonal-text: #041E49;
  --oa-danger: #B3261E;
  --oa-danger-solid: #B3261E;
  --oa-danger-bg: #FCE8E6;
  --oa-warn: #7A4F01;
  --oa-warn-bg: #FEF7E0;
  --oa-ok: #137333;
  --oa-ok-bg: #E6F4EA;
  --oa-elevation: 0 2px 6px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05);
  --oa-elevation-lg: 0 8px 24px rgba(0, 0, 0, 0.14);
  --oa-radius-sm: 8px;
  --oa-radius-md: 12px;
  --oa-radius-lg: 20px;
  --oa-radius-pill: 9999px;
  --oa-font-sans: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif;
  --oa-font-mono: "Cascadia Mono", "Consolas", ui-monospace, monospace;
}

@media (prefers-color-scheme: dark) {
  :root[data-theme="system"] {
    --oa-bg: #131314;
    --oa-surface: #1E1F20;
    --oa-surface-low: #282A2C;
    --oa-surface-high: #333537;
    --oa-text: #E3E3E3;
    --oa-text-muted: #C4C7C5;
    --oa-accent: #A8C7FA;
    --oa-accent-hover: #8AB4F8;
    --oa-on-accent: #062E6F;
    --oa-tonal-bg: #0842A0;
    --oa-tonal-text: #D3E3FD;
    --oa-danger: #F2B8B5;
    --oa-danger-solid: #B3261E;
    --oa-danger-bg: #410E0B;
    --oa-warn: #FDD663;
    --oa-warn-bg: #3B2906;
    --oa-ok: #A8DAB5;
    --oa-ok-bg: #0F341D;
  }
}

:root[data-theme="dark"] {
  --oa-bg: #131314;
  --oa-surface: #1E1F20;
  --oa-surface-low: #282A2C;
  --oa-surface-high: #333537;
  --oa-text: #E3E3E3;
  --oa-text-muted: #C4C7C5;
  --oa-accent: #A8C7FA;
  --oa-accent-hover: #8AB4F8;
  --oa-on-accent: #062E6F;
  --oa-tonal-bg: #0842A0;
  --oa-tonal-text: #D3E3FD;
  --oa-danger: #F2B8B5;
  --oa-danger-solid: #B3261E;
  --oa-danger-bg: #410E0B;
  --oa-warn: #FDD663;
  --oa-warn-bg: #3B2906;
  --oa-ok: #A8DAB5;
  --oa-ok-bg: #0F341D;
}
```

## Layout & Surface Architecture
- **Artifact host preview**: full-bleed `<div id="root"></div>` with zero header bar and zero borders. One low-opacity floating M3 corner trigger (`bottom-right`, hideable, shortcut `Alt+,`) opens a borderless tonal menu linking to Settings (`/permissions?id=...`).
- **Control pages** (`Consent`, `Settings`, `Shell Error`): borderless centered M3 container (`max-width: 660px`) using tonal surface layering (`--oa-bg` canvas, `--oa-surface` card at `20px` radius with soft elevation, `--oa-surface-low` nested rows at `12px` radius, `9999px` M3 pill buttons).
- **Error overlay**: borderless `20px` M3 dialog inside Shadow DOM with tonal `--oa-surface-low` code frame and `Copy for AI` pill action.

## Interaction & Motion
- `MOTION 1`: 150ms cubic-bezier M3 state transitions on surfaces/buttons, suppressed under `@media (prefers-reduced-motion: reduce)`.
- Keyboard: logical Tab order, `2px` `--oa-accent` `:focus-visible` outline (`outline-offset: 2px`), Escape closes menus and dismissible overlays, `Alt+,` toggles corner menu, 44px minimum touch targets on mobile.
