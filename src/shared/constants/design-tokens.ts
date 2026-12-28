export const DESIGN_TOKENS_CSS = `
:root, :host {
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
  :root[data-theme="system"], :host([data-theme="system"]) {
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

:root[data-theme="dark"], :host([data-theme="dark"]) {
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

button:not(:disabled),
a[href],
summary,
select,
label[for],
input[type="checkbox"]:not(:disabled),
input[type="radio"]:not(:disabled),
[role="button"]:not([aria-disabled="true"]) {
  cursor: pointer;
}

button:disabled,
[aria-disabled="true"] {
  cursor: not-allowed;
}

:focus-visible {
  outline: 2px solid var(--oa-accent);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;
