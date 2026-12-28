import { APP_DISPLAY_NAME } from "../shared/constants/cli";
import { SSE_EVENTS, SVG_XML_NAMESPACE } from "../shared/constants/http";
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

function createTuneIconSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_XML_NAMESPACE, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const d of ["M4 6h16M4 12h16M4 18h16", "M8 4v4M16 10v4M10 16v4"]) {
    const path = document.createElementNS(SVG_XML_NAMESPACE, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

function resolveInitialTheme(metaTheme: ThemeMode, isExported: boolean): ThemeMode {
  if (!isExported) return metaTheme;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // Ignore blocked storage.
  }
  return metaTheme;
}

export function createHostChrome(meta: HostRuntimeMeta): HostChromeController {
  const host = document.createElement("div");
  host.id = "open-artifact-chrome";
  const shadow = host.attachShadow({ mode: "open" });

  let theme = resolveInitialTheme(meta.theme, meta.isExported);
  const applyTheme = (next: ThemeMode) => {
    theme = next;
    host.setAttribute("data-theme", next);
  };
  applyTheme(theme);

  const style = document.createElement("style");
  style.textContent = HOST_CHROME_CSS;

  const corner = document.createElement("div");
  corner.className = "oa-corner";

  const menu = document.createElement("div");
  menu.className = "oa-menu";
  menu.hidden = true;

  const head = document.createElement("div");
  head.className = "oa-menu-head";

  const badge = document.createElement("span");
  badge.className = "oa-logo-badge";
  const logoImg = document.createElement("img");
  logoImg.className = "oa-logo";
  logoImg.src = BRAND_LOGO_DATA_URI;
  logoImg.width = 20;
  logoImg.height = 20;
  logoImg.alt = "";
  badge.append(logoImg);

  const wordmark = document.createElement("span");
  wordmark.className = "oa-wordmark";
  wordmark.textContent = APP_DISPLAY_NAME;

  const tag = document.createElement("span");
  tag.className = "oa-tag";
  tag.textContent = UI_MESSAGES.LOCAL_ARTIFACT_LABEL;

  head.append(badge, wordmark, tag);

  const fileLabel = document.createElement("div");
  fileLabel.className = "oa-filename";
  fileLabel.textContent = meta.fileName;
  fileLabel.title = meta.fileName;

  const menuActions = document.createElement("div");
  menuActions.className = "oa-menu-actions";

  if (!meta.isExported && meta.permissionsUrl) {
    const settingsLink = document.createElement("a");
    settingsLink.href = meta.permissionsUrl;
    settingsLink.target = "_blank";
    settingsLink.rel = "noopener noreferrer";
    settingsLink.className = "oa-btn oa-btn-tonal";
    settingsLink.textContent = UI_MESSAGES.PERMISSIONS_BUTTON_LABEL;
    menuActions.append(settingsLink);
  } else {
    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "oa-btn oa-btn-tonal";
    const syncThemeLabel = () => {
      themeBtn.textContent = `${UI_MESSAGES.THEME_TOGGLE_LABEL}: ${theme[0]?.toUpperCase()}${theme.slice(1)}`;
    };
    syncThemeLabel();
    themeBtn.addEventListener("click", () => {
      const next = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length] ?? "system";
      applyTheme(next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage error.
      }
      syncThemeLabel();
    });
    const exportNote = document.createElement("p");
    exportNote.className = "oa-popover-note";
    exportNote.textContent = meta.exportReminderBanner;
    menuActions.append(themeBtn, exportNote);
  }

  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "oa-fab";
  fab.setAttribute("aria-label", UI_MESSAGES.SETTINGS_TRIGGER_ARIA);
  fab.setAttribute("aria-expanded", "false");
  fab.append(createTuneIconSvg());

  const hideBtn = document.createElement("button");
  hideBtn.type = "button";
  hideBtn.className = "oa-btn";
  hideBtn.textContent = UI_MESSAGES.HIDE_TRIGGER_LABEL;
  hideBtn.addEventListener("click", () => {
    menu.hidden = true;
    fab.hidden = true;
    fab.setAttribute("aria-expanded", "false");
  });
  menuActions.append(hideBtn);

  menu.append(head, fileLabel, menuActions);
  corner.append(menu, fab);

  const toggleMenu = (open: boolean) => {
    fab.hidden = false;
    menu.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (!open) fab.focus();
  };

  fab.addEventListener("click", () => {
    toggleMenu(Boolean(menu.hidden));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      toggleMenu(false);
    } else if (event.altKey && event.key === ",") {
      event.preventDefault();
      if (fab.hidden) toggleMenu(true);
      else toggleMenu(Boolean(menu.hidden));
    }
  });

  const snackbar = document.createElement("div");
  snackbar.className = "oa-snackbar";
  snackbar.setAttribute("role", "status");
  snackbar.setAttribute("aria-live", "polite");
  snackbar.hidden = true;
  const snackText = document.createElement("span");
  const snackClose = document.createElement("button");
  snackClose.type = "button";
  snackClose.className = "oa-snackbar-close";
  snackClose.textContent = "Dismiss";
  snackClose.addEventListener("click", () => {
    snackbar.hidden = true;
  });
  snackbar.append(snackText, snackClose);

  if (meta.isExported) {
    snackText.textContent = meta.exportReminderBanner;
    snackbar.hidden = false;
  }

  const overlaySlot = document.createElement("div");
  shadow.append(style, corner, snackbar, overlaySlot);
  document.body.appendChild(host);

  if (!meta.isExported && meta.eventsRoute) {
    const source = new EventSource(meta.eventsRoute);
    source.addEventListener(SSE_EVENTS.RELOAD, () => window.location.reload());
    source.addEventListener(SSE_EVENTS.BUILD_ERROR, () => window.location.reload());
  }

  return {
    showError(state) {
      renderErrorOverlay(overlaySlot, meta, state, () => {});
    },
    showNotice(text) {
      snackText.textContent = text;
      snackbar.hidden = false;
    },
    clearError() {
      overlaySlot.replaceChildren();
    },
  };
}
