import { UI_MESSAGES } from "../shared/constants/messages";
import type { HostRuntimeMeta, OverlayErrorState } from "./types";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand when clipboard permission is unavailable on file://.
  }

  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function renderErrorOverlay(
  container: HTMLElement,
  meta: HostRuntimeMeta,
  state: OverlayErrorState,
  onDismiss: () => void,
): void {
  container.replaceChildren();

  const backdrop = document.createElement("div");
  backdrop.className = "oa-overlay-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "oa-err-title");

  const card = document.createElement("div");
  card.className = "oa-overlay-card";

  const head = document.createElement("div");
  head.className = "oa-overlay-head";

  const titleWrap = document.createElement("div");
  const title = document.createElement("h2");
  title.id = "oa-err-title";
  title.className = "oa-overlay-title";
  title.textContent = state.title;

  const sub = document.createElement("p");
  sub.className = "oa-overlay-sub";
  sub.textContent = state.isAiNotice ? meta.localAiUnavailableMessage : `File: ${meta.fileName}`;

  titleWrap.append(title, sub);
  head.append(titleWrap);

  const pre = document.createElement("pre");
  pre.className = "oa-code-frame";
  pre.textContent = state.messages.join("\n\n");

  const actions = document.createElement("div");
  actions.className = "oa-overlay-actions";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "oa-btn oa-btn-primary";
  copyBtn.textContent = UI_MESSAGES.COPY_FOR_AI_BUTTON;

  const statusSpan = document.createElement("span");
  statusSpan.className = "oa-copy-status";
  statusSpan.setAttribute("aria-live", "polite");
  statusSpan.hidden = true;

  const fallbackArea = document.createElement("textarea");
  fallbackArea.className = "oa-code-frame";
  fallbackArea.readOnly = true;
  fallbackArea.rows = 6;
  fallbackArea.hidden = true;
  fallbackArea.setAttribute("aria-label", "Copyable AI fix prompt");

  copyBtn.addEventListener("click", () => {
    const payload = [
      meta.copyForAiHeader,
      "",
      `File: ${meta.fileName}`,
      "Error:",
      ...state.messages,
    ].join("\n");
    void copyText(payload).then((ok) => {
      statusSpan.hidden = false;
      statusSpan.textContent = ok ? UI_MESSAGES.COPIED_FEEDBACK : UI_MESSAGES.COPY_FAILED_FEEDBACK;
      if (!ok) {
        fallbackArea.value = payload;
        fallbackArea.hidden = false;
        fallbackArea.focus();
        fallbackArea.select();
      }
    });
  });

  actions.append(copyBtn, statusSpan);

  if (state.dismissible) {
    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "oa-btn";
    dismissBtn.textContent = "Dismiss";
    dismissBtn.addEventListener("click", () => {
      container.replaceChildren();
      onDismiss();
    });
    actions.append(dismissBtn);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        document.removeEventListener("keydown", onKey);
        container.replaceChildren();
        onDismiss();
      }
    };
    document.addEventListener("keydown", onKey);
  }

  card.append(head, pre, actions, fallbackArea);
  backdrop.append(card);
  container.append(backdrop);
  copyBtn.focus();
}
