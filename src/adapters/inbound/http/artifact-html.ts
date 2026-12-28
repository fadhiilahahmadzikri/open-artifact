import type { HostRuntimeMeta } from "../../../runtime/types";
import { RUNTIME_MOUNT_ROOT_ID } from "../../../shared/constants/artifact";
import { APP_DISPLAY_NAME } from "../../../shared/constants/cli";
import { PREVIEW_ROUTES } from "../../../shared/constants/http";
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

function serializeMetaJson(meta: HostRuntimeMeta): string {
  return JSON.stringify(meta).replaceAll("<", "\\u003c");
}

export function buildArtifactHtmlPage(meta: HostRuntimeMeta, hasAppCss: boolean): string {
  const cssLink = hasAppCss ? `<link rel="stylesheet" href="${PREVIEW_ROUTES.APP_CSS}">` : "";
  return [
    "<!doctype html>",
    '<html lang="en" data-theme="system">',
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(meta.fileName)} - ${APP_DISPLAY_NAME}</title>`,
    `  <link rel="icon" type="image/png" href="${BRAND_LOGO_DATA_URI}">`,
    `  <link rel="stylesheet" href="${PREVIEW_ROUTES.COMPAT_CSS}">`,
    cssLink ? `  ${cssLink}` : "",
    `  <script src="${PREVIEW_ROUTES.TAILWIND_JS}"></script>`,
    "</head>",
    "<body>",
    `  <div id="${RUNTIME_MOUNT_ROOT_ID}"></div>`,
    `  <script type="application/json" id="__oa_meta__">${serializeMetaJson(meta)}</script>`,
    `  <script type="module" src="${PREVIEW_ROUTES.APP_JS}"></script>`,
    "</body>",
    "</html>",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildArtifactErrorHtmlPage(meta: HostRuntimeMeta): string {
  return [
    "<!doctype html>",
    '<html lang="en" data-theme="system">',
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(UI_MESSAGES.BUILD_ERROR_TITLE)} - ${escapeHtml(meta.fileName)}</title>`,
    `  <link rel="icon" type="image/png" href="${BRAND_LOGO_DATA_URI}">`,
    "</head>",
    "<body>",
    `  <div id="${RUNTIME_MOUNT_ROOT_ID}"></div>`,
    `  <script type="application/json" id="__oa_meta__">${serializeMetaJson(meta)}</script>`,
    `  <script src="${PREVIEW_ROUTES.ERROR_VIEW_JS}" data-error-only="true"></script>`,
    "</body>",
    "</html>",
  ].join("\n");
}
