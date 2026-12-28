export const HOST_OVERLAY_CSS = `
.oa-popover-note {
  margin: 0;
  font-size: 12px;
  color: var(--oa-text-muted);
}

.oa-overlay-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(19, 19, 20, 0.56);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 48px 16px 24px;
  overflow-y: auto;
}

.oa-overlay-card {
  width: min(720px, 100%);
  border: none;
  border-radius: var(--oa-radius-lg);
  background: var(--oa-surface);
  color: var(--oa-text);
  box-shadow: var(--oa-elevation-lg);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.oa-overlay-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.oa-overlay-title {
  margin: 0;
  font-size: 20px;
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
  padding: 14px;
  border: none;
  border-radius: var(--oa-radius-md);
  background: var(--oa-surface-low);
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
  padding: 4px 10px;
  border-radius: var(--oa-radius-sm);
}

.oa-copy-status[hidden] {
  display: none;
}

@media (max-width: 640px) {
  .oa-fab {
    width: 44px;
    height: 44px;
  }
  .oa-btn {
    min-height: 44px;
    padding: 8px 16px;
  }
}
`;
