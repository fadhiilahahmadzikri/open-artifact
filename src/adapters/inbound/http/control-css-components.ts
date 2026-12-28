export const CONTROL_COMPONENTS_CSS = `
.oa-mono {
  font-family: var(--oa-font-mono);
  font-size: 13px;
  background: var(--oa-surface-low);
  padding: 3px 8px;
  border-radius: var(--oa-radius-sm);
  word-break: break-all;
}

.oa-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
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
  border: none;
  border-radius: var(--oa-radius-md);
  background: var(--oa-surface-low);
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
  padding: 4px 10px;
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
  padding: 12px 16px;
  border: none;
  border-radius: var(--oa-radius-md);
  background: var(--oa-surface-low);
  font-size: 14px;
}

.oa-status-error {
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
  padding: 8px 20px;
  border: none;
  border-radius: var(--oa-radius-pill);
  background: var(--oa-surface-low);
  color: var(--oa-text);
  font-family: var(--oa-font-sans);
  font-size: 14px;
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

.oa-btn:disabled {
  opacity: 0.6;
}

.oa-code {
  margin: 0;
  padding: 14px 16px;
  border: none;
  border-radius: var(--oa-radius-md);
  background: var(--oa-surface-low);
  font-family: var(--oa-font-mono);
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: auto;
}

.oa-field {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border: none;
  border-radius: var(--oa-radius-md);
  background: var(--oa-surface-low);
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
}

.oa-field:hover {
  background: var(--oa-surface-high);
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

.oa-segment-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 4px;
  border-radius: var(--oa-radius-pill);
  background: var(--oa-surface-low);
}

.oa-segment {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  border-radius: var(--oa-radius-pill);
  font-size: 13px;
  font-weight: 600;
  color: var(--oa-text-muted);
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1), color 150ms cubic-bezier(0.2, 0, 0, 1);
}

.oa-segment input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.oa-segment:has(input:checked) {
  background: var(--oa-tonal-bg);
  color: var(--oa-tonal-text);
}

.oa-segment:has(input:focus-visible) {
  outline: 2px solid var(--oa-accent);
  outline-offset: 2px;
}

@media (max-width: 600px) {
  .oa-main {
    margin: 14px auto 24px;
    padding: 0 14px;
  }
  .oa-card {
    padding: 20px;
  }
  .oa-pkg-item {
    grid-template-columns: 1fr;
  }
  .oa-btn {
    min-height: 44px;
    width: 100%;
  }
  .oa-segment {
    min-height: 44px;
  }
}
`;
