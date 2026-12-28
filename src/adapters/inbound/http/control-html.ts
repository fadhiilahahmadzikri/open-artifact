import type { ThemeMode } from "../../../application/ports/ports";
import type { PackageCandidate } from "../../../domain/dependency/dependency";
import type { ArtifactPermissions } from "../../../domain/policy/artifact-permissions";
import { APP_DISPLAY_NAME } from "../../../shared/constants/cli";
import { CONTROL_ROUTES } from "../../../shared/constants/http";
import { BRAND_LOGO_DATA_URI } from "../../../shared/constants/logo";
import { UI_MESSAGES } from "../../../shared/constants/messages";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildControlShell(title: string, bodyHtml: string, theme: ThemeMode): string {
  return [
    "<!doctype html>",
    `<html lang="en" data-theme="${escapeHtml(theme)}">`,
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(title)} - ${APP_DISPLAY_NAME}</title>`,
    `  <link rel="icon" type="image/png" href="${BRAND_LOGO_DATA_URI}">`,
    `  <link rel="stylesheet" href="${CONTROL_ROUTES.CONTROL_CSS}">`,
    "</head>",
    "<body>",
    '  <header class="oa-shell-header">',
    '    <div class="oa-shell-header-inner">',
    `      <span class="oa-brand"><span class="oa-logo-badge"><img class="oa-logo" src="${BRAND_LOGO_DATA_URI}" width="22" height="22" alt=""></span>${APP_DISPLAY_NAME}</span>`,
    "    </div>",
    "  </header>",
    `  <main class="oa-main">${bodyHtml}</main>`,
    '  <footer class="oa-footer">Local preview control surface on 127.0.0.1.</footer>',
    `  <script src="${CONTROL_ROUTES.CONTROL_JS}"></script>`,
    "</body>",
    "</html>",
  ].join("\n");
}

export function buildConsentPage(input: {
  readonly requestId: string;
  readonly csrfToken: string;
  readonly fileName: string;
  readonly candidates: readonly PackageCandidate[];
  readonly theme: ThemeMode;
}): string {
  if (input.candidates.length === 0) {
    return buildControlShell(
      UI_MESSAGES.CONSENT_PAGE_TITLE,
      `<section class="oa-card">
        <h1>${escapeHtml(UI_MESSAGES.CONSENT_PAGE_TITLE)}</h1>
        <p class="oa-lead">${escapeHtml(UI_MESSAGES.CONSENT_EMPTY_STATE)}</p>
      </section>`,
      input.theme,
    );
  }

  const rows = input.candidates
    .map((pkg) => {
      const dateShort = pkg.publishedAt.slice(0, 10);
      const scriptTag = pkg.hasInstallScripts
        ? '<span class="oa-pill oa-pill-warn">Install scripts: Yes (ignored with --ignore-scripts)</span>'
        : '<span class="oa-pill oa-pill-ok">Install scripts: None</span>';
      return `<li class="oa-pkg-item">
        <div>
          <div class="oa-pkg-name">${escapeHtml(pkg.name)}@${escapeHtml(pkg.version)}</div>
          <div class="oa-pkg-meta">Published: <time datetime="${escapeHtml(pkg.publishedAt)}">${escapeHtml(dateShort)}</time></div>
        </div>
        <div>${scriptTag}</div>
      </li>`;
    })
    .join("");

  const body = `<section class="oa-card">
    <div>
      <h1>${escapeHtml(UI_MESSAGES.CONSENT_PAGE_TITLE)}</h1>
      <p class="oa-lead">${escapeHtml(UI_MESSAGES.CONSENT_SUBTITLE)}</p>
    </div>
    <div>Artifact: <code class="oa-mono">${escapeHtml(input.fileName)}</code></div>
    <ul class="oa-pkg-list">${rows}</ul>
    <div class="oa-status-box" data-consent-status aria-live="polite" hidden></div>
    <div class="oa-actions">
      <button type="button" class="oa-btn oa-btn-primary" data-consent-action="approved"
        data-request-id="${escapeHtml(input.requestId)}" data-csrf-token="${escapeHtml(input.csrfToken)}">${escapeHtml(UI_MESSAGES.CONSENT_APPROVE_ACTION)}</button>
      <button type="button" class="oa-btn" data-consent-action="denied"
        data-request-id="${escapeHtml(input.requestId)}" data-csrf-token="${escapeHtml(input.csrfToken)}">${escapeHtml(UI_MESSAGES.CONSENT_REFUSE_ACTION)}</button>
    </div>
  </section>`;

  return buildControlShell(UI_MESSAGES.CONSENT_PAGE_TITLE, body, input.theme);
}

export function buildPermissionsPage(input: {
  readonly artifactId: string;
  readonly fileName: string;
  readonly csrfToken: string;
  readonly permissions: ArtifactPermissions;
  readonly theme: ThemeMode;
  readonly artifactUrl: string;
}): string {
  const modes: readonly { readonly value: ThemeMode; readonly label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];
  const themeRadios = modes
    .map(
      (mode) => `<label class="oa-segment" for="theme-${mode.value}">
        <input id="theme-${mode.value}" type="radio" name="theme" value="${mode.value}" ${input.theme === mode.value ? "checked" : ""}>
        <span>${mode.label}</span>
      </label>`,
    )
    .join("");

  const body = `<section class="oa-card">
    <div>
      <h1>${escapeHtml(UI_MESSAGES.PERMISSIONS_PAGE_TITLE)}</h1>
      <p class="oa-lead">Applies to <code class="oa-mono">${escapeHtml(input.fileName)}</code>.</p>
    </div>
    <form class="oa-section" data-permissions-form>
      <input type="hidden" name="artifactId" value="${escapeHtml(input.artifactId)}">
      <input type="hidden" name="token" value="${escapeHtml(input.csrfToken)}">
      <div class="oa-section">
        <h2 class="oa-section-title">${escapeHtml(UI_MESSAGES.THEME_TOGGLE_LABEL)}</h2>
        <div class="oa-segment-group" role="radiogroup" aria-label="${escapeHtml(UI_MESSAGES.THEME_TOGGLE_LABEL)}">
          ${themeRadios}
        </div>
      </div>
      <div class="oa-section">
        <h2 class="oa-section-title">Runtime permissions</h2>
        <label class="oa-field" for="perm-network">
          <input id="perm-network" type="checkbox" name="allowNetwork" ${input.permissions.allowNetwork ? "checked" : ""}>
          <span>
            <strong>${escapeHtml(UI_MESSAGES.ALLOW_NETWORK_LABEL)}</strong>
            <span class="oa-field-desc">Allows fetch, XHR, and external media/font requests from this artifact.</span>
          </span>
        </label>
        <label class="oa-field" for="perm-eval">
          <input id="perm-eval" type="checkbox" name="allowEval" ${input.permissions.allowEval ? "checked" : ""}>
          <span>
            <strong>${escapeHtml(UI_MESSAGES.ALLOW_EVAL_LABEL)}</strong>
            <span class="oa-field-desc">Adds 'unsafe-eval' to this artifact's script policy for dynamic code generation.</span>
          </span>
        </label>
      </div>
      <div class="oa-status-box" data-permissions-status aria-live="polite" hidden></div>
      <div class="oa-actions">
        <button type="submit" class="oa-btn oa-btn-primary">${escapeHtml(UI_MESSAGES.PERMISSIONS_SAVE_BUTTON)}</button>
        <a class="oa-btn" href="${escapeHtml(input.artifactUrl)}">${escapeHtml(UI_MESSAGES.PERMISSIONS_RETURN_LINK)}</a>
      </div>
    </form>
  </section>`;

  return buildControlShell(UI_MESSAGES.PERMISSIONS_PAGE_TITLE, body, input.theme);
}

export function buildShellErrorPage(input: {
  readonly title: string;
  readonly message: string;
  readonly details: readonly string[];
  readonly theme: ThemeMode;
}): string {
  const detailsText = [input.message, ...input.details].join("\n");
  const copyPayload = `${UI_MESSAGES.COPY_FOR_AI_PROMPT_HEADER}\n\nError:\n${detailsText}`;
  const body = `<section class="oa-card oa-card-danger">
    <div>
      <h1>${escapeHtml(input.title)}</h1>
      <p class="oa-lead">${escapeHtml(input.message)}</p>
    </div>
    <pre class="oa-code">${escapeHtml(detailsText)}</pre>
    <pre hidden data-copy-payload>${escapeHtml(copyPayload)}</pre>
    <div class="oa-status-box" data-copy-status aria-live="polite" hidden></div>
    <div class="oa-actions">
      <button type="button" class="oa-btn oa-btn-primary" data-copy-ai>${escapeHtml(UI_MESSAGES.COPY_FOR_AI_BUTTON)}</button>
    </div>
  </section>`;

  return buildControlShell(input.title, body, input.theme);
}
