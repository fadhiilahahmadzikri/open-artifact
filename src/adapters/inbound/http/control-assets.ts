import { CONTROL_ROUTES } from "../../../shared/constants/http";
import { UI_MESSAGES } from "../../../shared/constants/messages";
import { THEME_STORAGE_KEY } from "../../../shared/constants/security";
import { CONTROL_COMPONENTS_CSS } from "./control-css-components";
import { CONTROL_LAYOUT_CSS } from "./control-css-layout";

export const CONTROL_PAGE_CSS = `${CONTROL_LAYOUT_CSS}\n${CONTROL_COMPONENTS_CSS}`;

export const CONTROL_PAGE_JS = `
(() => {
  const THEME_KEY = ${JSON.stringify(THEME_STORAGE_KEY)};
  const THEME_LABEL = ${JSON.stringify(UI_MESSAGES.THEME_TOGGLE_LABEL)};
  const CYCLE = ["system", "light", "dark"];
  const root = document.documentElement;
  const themeBtn = document.querySelector("[data-theme-toggle]");

  function readTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") return saved;
    } catch {}
    return "system";
  }

  function applyTheme(mode) {
    root.setAttribute("data-theme", mode);
    if (themeBtn) {
      themeBtn.textContent = THEME_LABEL + ": " + mode[0].toUpperCase() + mode.slice(1);
    }
  }

  let currentTheme = readTheme();
  applyTheme(currentTheme);

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = CYCLE[(CYCLE.indexOf(currentTheme) + 1) % CYCLE.length] || "system";
      currentTheme = next;
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {}
      applyTheme(next);
    });
  }

  const consentStatus = document.querySelector("[data-consent-status]");
  const consentButtons = Array.from(document.querySelectorAll("[data-consent-action]"));
  if (consentButtons.length > 0 && consentStatus) {
    consentButtons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const decision = btn.getAttribute("data-consent-action");
        const requestId = btn.getAttribute("data-request-id");
        const token = btn.getAttribute("data-csrf-token");
        consentButtons.forEach((b) => { b.disabled = true; });
        consentStatus.hidden = false;
        consentStatus.className = "oa-status-box";
        consentStatus.textContent =
          decision === "approved"
            ? ${JSON.stringify(UI_MESSAGES.CONSENT_LOADING_STATE)}
            : ${JSON.stringify(UI_MESSAGES.CONSENT_REFUSED_STATE)};

        try {
          const res = await fetch(${JSON.stringify(CONTROL_ROUTES.CONSENT_DECIDE)}, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ requestId, token, decision }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            consentStatus.className = "oa-status-box oa-status-error";
            consentStatus.textContent = data.error || ${JSON.stringify(UI_MESSAGES.REQUEST_FAILED)};
            if (decision === "approved") {
              consentButtons.forEach((b) => { b.disabled = false; });
            }
            return;
          }
          if (decision === "approved" && data.redirectUrl) {
            window.location.href = data.redirectUrl;
            return;
          }
          consentStatus.className = "oa-status-box oa-status-error";
          consentStatus.textContent = data.message || ${JSON.stringify(UI_MESSAGES.CONSENT_REFUSED_STATE)};
        } catch (err) {
          consentStatus.className = "oa-status-box oa-status-error";
          consentStatus.textContent = String(err);
          consentButtons.forEach((b) => { b.disabled = false; });
        }
      });
    });
  }

  const permForm = document.querySelector("[data-permissions-form]");
  const permStatus = document.querySelector("[data-permissions-status]");
  if (permForm && permStatus) {
    permForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(permForm);
      const submitBtn = permForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch(${JSON.stringify(CONTROL_ROUTES.PERMISSIONS_UPDATE)}, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            artifactId: fd.get("artifactId"),
            token: fd.get("token"),
            allowNetwork: fd.get("allowNetwork") === "on",
            allowEval: fd.get("allowEval") === "on",
          }),
        });
        const data = await res.json();
        permStatus.hidden = false;
        if (!res.ok || !data.ok) {
          permStatus.className = "oa-status-box oa-status-error";
          permStatus.textContent = data.error || ${JSON.stringify(UI_MESSAGES.PERMISSIONS_SAVE_FAILED)};
        } else {
          permStatus.className = "oa-status-box oa-status-ok";
          permStatus.textContent = ${JSON.stringify(UI_MESSAGES.PERMISSIONS_SAVED)};
        }
      } catch (err) {
        permStatus.hidden = false;
        permStatus.className = "oa-status-box oa-status-error";
        permStatus.textContent = String(err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  const copyBtn = document.querySelector("[data-copy-ai]");
  const copyPayload = document.querySelector("[data-copy-payload]");
  const copyStatus = document.querySelector("[data-copy-status]");
  if (copyBtn && copyPayload && copyStatus) {
    copyBtn.addEventListener("click", async () => {
      const text = copyPayload.textContent || "";
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.left = "-9999px";
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand("copy");
        area.remove();
      }
      copyStatus.hidden = false;
      copyStatus.className = ok ? "oa-status-box oa-status-ok" : "oa-status-box oa-status-error";
      copyStatus.textContent = ok
        ? ${JSON.stringify(UI_MESSAGES.COPIED_FEEDBACK)}
        : ${JSON.stringify(UI_MESSAGES.COPY_FAILED_FEEDBACK)};
    });
  }
})();
`;
