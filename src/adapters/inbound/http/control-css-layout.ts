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
  border-bottom: 1px solid var(--oa-divider);
  background: var(--oa-surface);
}

.oa-shell-header-inner {
  width: min(720px, 100%);
  margin: 0 auto;
  padding: 12px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.oa-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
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

.oa-main {
  width: min(720px, 100%);
  margin: 32px auto;
  padding: 0 20px;
  flex: 1 0 auto;
}

.oa-card {
  background: var(--oa-surface);
  border: 1px solid var(--oa-divider);
  border-top: 2px solid var(--oa-accent);
  border-radius: var(--oa-radius-lg);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.oa-card-danger {
  border-top-color: var(--oa-danger-solid);
}

h1 {
  margin: 0;
  font-size: 22px;
  line-height: 1.25;
  font-weight: 700;
}

.oa-lead {
  margin: 0;
  color: var(--oa-text-muted);
}

.oa-footer {
  width: min(720px, 100%);
  margin: 0 auto 24px;
  padding: 0 20px;
  font-size: 13px;
  color: var(--oa-text-muted);
}
`;
