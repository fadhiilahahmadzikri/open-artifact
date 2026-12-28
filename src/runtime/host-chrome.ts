import { APP_DISPLAY_NAME } from "../shared/constants/cli";
import { SSE_EVENTS } from "../shared/constants/http";
import { BRAND_LOGO_DATA_URI } from "../shared/constants/logo";
import { UI_MESSAGES } from "../shared/constants/messages";
import { THEME_STORAGE_KEY } from "../shared/constants/security";
import { renderErrorOverlay } from "./error-overlay";
import { HOST_CHROME_CSS } from "./host-styles";
import type { HostRuntimeMeta, OverlayErrorState } from "./types";

type ThemeMode = "system" | "light" | "dark";
const THEME_CYCLE: readonly ThemeMode[] = ["system", "light", "dark"];

export interface HostChromeController {
  showError(state: OverlayErrorState): void;
  showNotice(text: string): void;
  clearError(): void;
}

function readSavedTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // Ignore storage errors if blocked.
  }
  return "system";
}

function saveTheme(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors.
  }
}

export function createHostChrome(meta: HostRuntimeMeta): HostChromeController {
  const host = document.createElement("div");
  host.id = "open-artifact-chrome";
  const shadow = host.attachShadow({ mode: "open" });

  let theme = readSavedTheme();
  const applyTheme = (next: ThemeMode) => {
    theme = next;
    host.setAttribute("data-theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };
  applyTheme(theme);

  const style = document.createElement("style");
  style.textContent = HOST_CHROME_CSS;

  const bar = document.createElement("header");
  bar.className = "oa-bar";
  bar.setAttribute("aria-label", `${APP_DISPLAY_NAME} host bar`);

  const identity = document.createElement("div");
  identity.className = "oa-identity";

  const logoBadge = document.createElement("span");
  logoBadge.className = "oa-logo-badge";
  const logoImg = document.createElement("img");
  logoImg.className = "oa-logo";
  logoImg.src = BRAND_LOGO_DATA_URI;
  logoImg.width = 20;
  logoImg.height = 20;
  logoImg.alt = "";
  logoBadge.append(logoImg);

  const wordmark = document.createElement("span");
  wordmark.className = "oa-wordmark";
  wordmark.textContent = APP_DISPLAY_NAME;

  const tag = document.createElement("span");
  tag.className = "oa-tag";
  tag.textContent = UI_MESSAGES.LOCAL_ARTIFACT_LABEL;

  const fileLabel = document.createElement("span");
  fileLabel.className = "oa-filename";
  fileLabel.textContent = meta.fileName;
  fileLabel.title = meta.fileName;

  const noticeBadge = document.createElement("span");
  noticeBadge.className = "oa-notice";
  if (meta.isExported) {
    noticeBadge.textContent = meta.exportReminderBanner;
  } else {
    noticeBadge.hidden = true;
  }

  identity.append(logoBadge, wordmark, tag, fileLabel, noticeBadge);

  const actions = document.createElement("div");
  actions.className = "oa-actions";

  const themeBtn = document.createElement("button");
  themeBtn.type = "button";
  themeBtn.className = "oa-btn";
  const updateThemeButton = () => {
    themeBtn.textContent = `${UI_MESSAGES.THEME_TOGGLE_LABEL}: ${theme[0]?.toUpperCase()}${theme.slice(1)}`;
  };
  updateThemeButton();
  themeBtn.addEventListener("click", () => {
    const idx = THEME_CYCLE.indexOf(theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length] ?? "system";
    applyTheme(next);
    saveTheme(next);
    updateThemeButton();
  });

  const permControl: HTMLElement =
    !meta.isExported && meta.permissionsUrl
      ? (() => {
          const link = document.createElement("a");
          link.href = meta.permissionsUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.className = "oa-btn";
          link.style.textDecoration = "none";
          link.textContent = UI_MESSAGES.PERMISSIONS_BUTTON_LABEL;
          return link;
        })()
      : (() => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "oa-btn";
          btn.textContent = UI_MESSAGES.PERMISSIONS_BUTTON_LABEL;
          btn.setAttribute("aria-expanded", "false");

          const popover = document.createElement("div");
          popover.className = "oa-popover";
          popover.hidden = true;

          const permNote = document.createElement("p");
          permNote.className = "oa-popover-note";
          permNote.textContent =
            "Exported HTML keeps offline CSP permissions (network: off, eval: off).";
          popover.append(permNote);

          const togglePopover = (open: boolean) => {
            popover.hidden = !open;
            btn.setAttribute("aria-expanded", String(open));
            if (!open) btn.focus();
          };
          btn.addEventListener("click", () => {
            togglePopover(Boolean(popover.hidden));
          });
          document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !popover.hidden) {
              togglePopover(false);
            }
          });
          actions.append(popover);
          return btn;
        })();

  actions.append(themeBtn, permControl);
  bar.append(identity, actions);

  const overlaySlot = document.createElement("div");
  shadow.append(style, bar, overlaySlot);

  if (document.body.firstChild) {
    document.body.insertBefore(host, document.body.firstChild);
  } else {
    document.body.appendChild(host);
  }

  if (!meta.isExported && meta.eventsRoute) {
    const source = new EventSource(meta.eventsRoute);
    source.addEventListener(SSE_EVENTS.RELOAD, () => {
      window.location.reload();
    });
    source.addEventListener(SSE_EVENTS.BUILD_ERROR, () => {
      window.location.reload();
    });
  }

  return {
    showError(state) {
      renderErrorOverlay(overlaySlot, meta, state, () => {});
    },
    showNotice(text) {
      noticeBadge.hidden = false;
      noticeBadge.textContent = text;
    },
    clearError() {
      overlaySlot.replaceChildren();
    },
  };
}
