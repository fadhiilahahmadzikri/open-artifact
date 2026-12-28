export const DESIGN_TOKENS_CSS = `
:root, :host {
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
  :root[data-theme="system"], :host([data-theme="system"]) {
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

:root[data-theme="dark"], :host([data-theme="dark"]) {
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
  outline: 2px solid var(--oa-accent-text);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;
