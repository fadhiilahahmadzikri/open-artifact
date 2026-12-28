import { DESIGN_TOKENS_CSS } from "../shared/constants/design-tokens";

export const HOST_BAR_CSS = `
${DESIGN_TOKENS_CSS}

:host {
  all: initial;
  display: block;
  font-family: var(--oa-font-sans);
  color: var(--oa-text);
  position: relative;
  z-index: 2147483647;
}

.oa-bar {
  position: sticky;
  top: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  min-height: 44px;
  padding: 6px 14px;
  background: var(--oa-surface);
  color: var(--oa-text);
  border-bottom: 1px solid var(--oa-divider);
  border-top: 2px solid var(--oa-accent);
  font-size: 13px;
  line-height: 1.4;
}

.oa-identity {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.oa-wordmark {
  font-weight: 700;
  letter-spacing: -0.01em;
}

.oa-logo-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 5px;
  background: #1B1D22;
  padding: 2px;
  flex-shrink: 0;
}

.oa-logo {
  display: block;
  width: 20px;
  height: 20px;
}

.oa-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: var(--oa-radius-sm);
  background: var(--oa-surface-subtle);
  color: var(--oa-text-muted);
  font-size: 12px;
  font-weight: 600;
}

.oa-filename {
  font-family: var(--oa-font-mono);
  font-size: 12px;
  color: var(--oa-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 320px;
}

.oa-notice {
  padding: 2px 8px;
  border-radius: var(--oa-radius-sm);
  background: var(--oa-warn-bg);
  color: var(--oa-warn);
  font-size: 12px;
  font-weight: 500;
}

.oa-actions {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.oa-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 30px;
  padding: 4px 10px;
  border-radius: var(--oa-radius-md);
  border: 1px solid var(--oa-border-control);
  background: var(--oa-surface);
  color: var(--oa-text);
  font-family: var(--oa-font-sans);
  font-size: 12px;
  font-weight: 600;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.oa-btn:hover:not(:disabled) {
  background: var(--oa-surface-subtle);
}

.oa-btn:active:not(:disabled) {
  background: var(--oa-divider);
}

.oa-btn-primary {
  background: var(--oa-accent);
  border-color: var(--oa-accent);
  color: var(--oa-on-accent);
}

.oa-btn-primary:hover:not(:disabled) {
  background: var(--oa-accent-hover);
  border-color: var(--oa-accent-hover);
}
`;
