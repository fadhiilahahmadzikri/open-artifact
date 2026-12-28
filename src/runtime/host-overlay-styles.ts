export const HOST_OVERLAY_CSS = `
.oa-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: min(300px, calc(100vw - 24px));
  padding: 12px;
  border-radius: var(--oa-radius-lg);
  border: 1px solid var(--oa-border-control);
  background: var(--oa-surface);
  color: var(--oa-text);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.16);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.oa-popover[hidden] {
  display: none;
}

.oa-popover-note {
  margin: 0;
  font-size: 12px;
  color: var(--oa-text-muted);
}

.oa-overlay-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(19, 20, 23, 0.55);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 48px 16px 24px;
  overflow-y: auto;
}

.oa-overlay-card {
  width: min(740px, 100%);
  border-radius: var(--oa-radius-lg);
  border: 1px solid var(--oa-border-control);
  border-top: 3px solid var(--oa-danger-solid);
  background: var(--oa-surface);
  color: var(--oa-text);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.24);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.oa-overlay-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.oa-overlay-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--oa-danger);
}

.oa-overlay-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--oa-text-muted);
}

.oa-code-frame {
  margin: 0;
  padding: 12px;
  border-radius: var(--oa-radius-md);
  border: 1px solid var(--oa-divider);
  background: var(--oa-surface-subtle);
  color: var(--oa-text);
  font-family: var(--oa-font-mono);
  font-size: 12.5px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: auto;
}

.oa-overlay-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.oa-copy-status {
  font-size: 12px;
  font-weight: 600;
  color: var(--oa-ok);
  background: var(--oa-ok-bg);
  padding: 3px 8px;
  border-radius: var(--oa-radius-sm);
}

.oa-copy-status[hidden] {
  display: none;
}

@media (max-width: 640px) {
  .oa-btn {
    min-height: 44px;
    padding: 8px 12px;
  }
  .oa-filename {
    max-width: 180px;
  }
}
`;
