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

.oa-corner {
  position: fixed;
  right: 16px;
  bottom: 16px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}

.oa-fab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: var(--oa-radius-pill);
  background: var(--oa-surface);
  color: var(--oa-text-muted);
  box-shadow: var(--oa-elevation);
  opacity: 0.42;
  transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1), transform 150ms cubic-bezier(0.2, 0, 0, 1);
}

.oa-fab:hover,
.oa-fab:focus-visible,
.oa-fab[aria-expanded="true"] {
  opacity: 1;
  background: var(--oa-surface-low);
  color: var(--oa-text);
}

.oa-fab[hidden] {
  display: none;
}

.oa-menu {
  width: min(272px, calc(100vw - 32px));
  padding: 14px;
  border: none;
  border-radius: var(--oa-radius-lg);
  background: var(--oa-surface);
  color: var(--oa-text);
  box-shadow: var(--oa-elevation-lg);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.oa-menu[hidden] {
  display: none;
}

.oa-menu-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.oa-logo-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: #1E1F20;
  padding: 2px;
  flex-shrink: 0;
}

.oa-logo {
  display: block;
  width: 20px;
  height: 20px;
}

.oa-wordmark {
  font-size: 13px;
  font-weight: 700;
}

.oa-tag {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: var(--oa-radius-sm);
  background: var(--oa-surface-low);
  color: var(--oa-text-muted);
  font-size: 11px;
  font-weight: 600;
}

.oa-filename {
  font-family: var(--oa-font-mono);
  font-size: 12px;
  color: var(--oa-text-muted);
  background: var(--oa-surface-low);
  padding: 6px 10px;
  border-radius: var(--oa-radius-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.oa-menu-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.oa-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 38px;
  padding: 8px 16px;
  border: none;
  border-radius: var(--oa-radius-pill);
  background: var(--oa-surface-low);
  color: var(--oa-text);
  font-family: var(--oa-font-sans);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
}

.oa-btn:hover:not(:disabled) {
  background: var(--oa-surface-high);
}

.oa-btn-primary {
  background: var(--oa-accent);
  color: var(--oa-on-accent);
}

.oa-btn-primary:hover:not(:disabled) {
  background: var(--oa-accent-hover);
}

.oa-btn-tonal {
  background: var(--oa-tonal-bg);
  color: var(--oa-tonal-text);
}

.oa-snackbar {
  position: fixed;
  left: 16px;
  bottom: 16px;
  max-width: min(440px, calc(100vw - 80px));
  padding: 10px 14px;
  border: none;
  border-radius: var(--oa-radius-md);
  background: var(--oa-surface-low);
  color: var(--oa-text);
  box-shadow: var(--oa-elevation-lg);
  font-size: 13px;
  line-height: 1.4;
  display: flex;
  align-items: center;
  gap: 10px;
}

.oa-snackbar[hidden] {
  display: none;
}

.oa-snackbar-close {
  min-height: 30px;
  padding: 4px 10px;
  border: none;
  border-radius: var(--oa-radius-pill);
  background: var(--oa-surface-high);
  color: var(--oa-text);
  font-size: 12px;
  font-weight: 600;
}
`;
