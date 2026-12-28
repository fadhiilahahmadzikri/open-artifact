import { DESIGN_TOKENS_CSS } from "../../../shared/constants/design-tokens";

export const CONTROL_LAYOUT_CSS = `
${DESIGN_TOKENS_CSS}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  background: var(--oa-bg);
  color: var(--oa-text);
  font-family: var(--oa-font-sans);
  font-size: 15px;
  line-height: 1.55;
  display: flex;
  flex-direction: column;
}

.oa-shell-header {
  background: transparent;
}

.oa-shell-header-inner {
  width: min(680px, 100%);
  margin: 20px auto 0;
  padding: 0 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.oa-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.oa-logo-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #1E1F20;
  padding: 3px;
  flex-shrink: 0;
}

.oa-logo {
  display: block;
  width: 22px;
  height: 22px;
}

.oa-main {
  width: min(680px, 100%);
  margin: 18px auto 32px;
  padding: 0 20px;
  flex: 1 0 auto;
}

.oa-card {
  background: var(--oa-surface);
  border: none;
  border-radius: var(--oa-radius-lg);
  box-shadow: var(--oa-elevation);
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.oa-card-danger {
  background: var(--oa-surface);
}

h1 {
  margin: 0;
  font-size: 24px;
  line-height: 1.25;
  font-weight: 600;
}

h2.oa-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--oa-text-muted);
}

.oa-lead {
  margin: 4px 0 0;
  color: var(--oa-text-muted);
}

.oa-footer {
  width: min(680px, 100%);
  margin: 0 auto 24px;
  padding: 0 20px;
  font-size: 12px;
  color: var(--oa-text-muted);
}
`;
