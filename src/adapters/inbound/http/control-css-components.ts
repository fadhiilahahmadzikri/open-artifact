export const CONTROL_COMPONENTS_CSS = `
.oa-mono {
  font-family: var(--oa-font-mono);
  font-size: 13px;
  background: var(--oa-surface-subtle);
  padding: 2px 6px;
  border-radius: var(--oa-radius-sm);
  word-break: break-all;
}

.oa-pkg-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.oa-pkg-item {
  border: 1px solid var(--oa-divider);
  border-radius: var(--oa-radius-md);
  padding: 14px 16px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 16px;
  align-items: center;
}

.oa-pkg-name {
  font-family: var(--oa-font-mono);
  font-weight: 600;
  font-size: 14px;
}

.oa-pkg-meta {
  font-size: 13px;
  color: var(--oa-text-muted);
}

.oa-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: var(--oa-radius-sm);
  font-size: 12px;
  font-weight: 600;
}

.oa-pill-ok {
  background: var(--oa-ok-bg);
  color: var(--oa-ok);
}

.oa-pill-warn {
  background: var(--oa-warn-bg);
  color: var(--oa-warn);
}

.oa-status-box {
  padding: 12px 14px;
  border-radius: var(--oa-radius-md);
  border: 1px solid var(--oa-divider);
  background: var(--oa-surface-subtle);
  font-size: 14px;
}

.oa-status-error {
  border-color: var(--oa-danger-solid);
  background: var(--oa-danger-bg);
  color: var(--oa-danger);
}

.oa-status-ok {
  background: var(--oa-ok-bg);
  color: var(--oa-ok);
}

.oa-status-box[hidden] {
  display: none;
}

.oa-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.oa-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 8px 16px;
  border-radius: var(--oa-radius-md);
  border: 1px solid var(--oa-border-control);
  background: var(--oa-surface);
  color: var(--oa-text);
  font-family: var(--oa-font-sans);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.oa-btn:hover:not(:disabled) {
  background: var(--oa-surface-subtle);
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

.oa-btn:disabled {
  opacity: 0.6;
}

.oa-code {
  margin: 0;
  padding: 14px;
  border-radius: var(--oa-radius-md);
  border: 1px solid var(--oa-divider);
  background: var(--oa-surface-subtle);
  font-family: var(--oa-font-mono);
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: auto;
}

.oa-field {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--oa-divider);
  border-radius: var(--oa-radius-md);
}

.oa-field input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  accent-color: var(--oa-accent);
}

.oa-field-desc {
  display: block;
  font-size: 13px;
  color: var(--oa-text-muted);
}

@media (max-width: 600px) {
  .oa-main {
    margin: 18px auto;
    padding: 0 14px;
  }
  .oa-card {
    padding: 18px;
  }
  .oa-pkg-item {
    grid-template-columns: 1fr;
  }
  .oa-btn {
    min-height: 44px;
    width: 100%;
  }
}
`;
