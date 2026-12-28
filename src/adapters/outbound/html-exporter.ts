import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { ExportHtmlInput, HtmlExporter } from "../../application/ports/ports";
import type { HostRuntimeMeta } from "../../runtime/types";
import type { AppConfig } from "../../shared/config/app-config";
import { RUNTIME_MOUNT_ROOT_ID } from "../../shared/constants/artifact";
import { APP_DISPLAY_NAME } from "../../shared/constants/cli";
import { BRAND_LOGO_DATA_URI } from "../../shared/constants/logo";
import { UI_MESSAGES } from "../../shared/constants/messages";
import { CSP_EXPORT_STATIC_PREFIX } from "../../shared/constants/security";
import { err, ok, type Result } from "../../shared/result";

function escapeDoubleQuotedAttr(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

function escapeScriptBody(js: string): string {
  return js.replaceAll("</script>", "<\\/script>");
}

function sha256Base64(content: string): string {
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(content);
  return hasher.digest("base64");
}

export class SelfContainedHtmlExporter implements HtmlExporter {
  private readonly config: AppConfig;

  constructor(config: AppConfig) {
    this.config = config;
  }

  async exportToFile(input: ExportHtmlInput): Promise<Result<string, string>> {
    try {
      const compatCss = existsSync(this.config.compatCssPath)
        ? await Bun.file(this.config.compatCssPath).text()
        : "";
      const tailwindJs = existsSync(this.config.tailwindBrowserPath)
        ? escapeScriptBody(await Bun.file(this.config.tailwindBrowserPath).text())
        : "";
      const appJs = escapeScriptBody(input.bundle.js);

      const scriptHashes = [sha256Base64(appJs)];
      if (tailwindJs) scriptHashes.unshift(sha256Base64(tailwindJs));

      const scriptSrc = `script-src ${scriptHashes.map((h) => `'sha256-${h}'`).join(" ")}`;
      const cspDirectives: string[] = [...CSP_EXPORT_STATIC_PREFIX];
      cspDirectives.splice(1, 0, scriptSrc);
      const cspContent = cspDirectives.join("; ");

      const meta: HostRuntimeMeta = {
        artifactId: input.artifact.id,
        fileName: input.artifact.fileName,
        allowNetwork: false,
        allowEval: false,
        isExported: true,
        localAiUnavailableMessage: UI_MESSAGES.LOCAL_AI_UNAVAILABLE,
        copyForAiHeader: UI_MESSAGES.COPY_FOR_AI_PROMPT_HEADER,
        sharedStorageNotice: UI_MESSAGES.SHARED_STORAGE_LOCAL_NOTICE,
        exportReminderBanner: UI_MESSAGES.EXPORT_REMINDER_BANNER,
        emptyRenderHint: UI_MESSAGES.EMPTY_RENDER_HINT,
        ambiguousExportTitle: UI_MESSAGES.AMBIGUOUS_EXPORT_TITLE,
        ambiguousExportHint: UI_MESSAGES.AMBIGUOUS_EXPORT_HINT,
        permissionsUrl: "",
        eventsRoute: "",
      };
      const metaJson = JSON.stringify(meta).replaceAll("<", "\\u003c");
      const combinedCss = [compatCss, input.bundle.css].filter(Boolean).join("\n");

      const html = [
        "<!doctype html>",
        '<html lang="en" data-theme="system">',
        "<head>",
        '  <meta charset="utf-8">',
        '  <meta name="viewport" content="width=device-width, initial-scale=1">',
        `  <meta http-equiv="Content-Security-Policy" content="${escapeDoubleQuotedAttr(cspContent)}">`,
        `  <title>${escapeDoubleQuotedAttr(input.artifact.fileName).replaceAll("<", "&lt;")} - ${APP_DISPLAY_NAME}</title>`,
        `  <link rel="icon" type="image/png" href="${BRAND_LOGO_DATA_URI}">`,
        combinedCss ? `  <style>${combinedCss.replaceAll("</style>", "<\\/style>")}</style>` : "",
        tailwindJs ? `  <script>${tailwindJs}</script>` : "",
        "</head>",
        "<body>",
        `  <div id="${RUNTIME_MOUNT_ROOT_ID}"></div>`,
        `  <script type="application/json" id="__oa_meta__">${metaJson}</script>`,
        `  <script type="module">${appJs}</script>`,
        "</body>",
        "</html>",
      ]
        .filter(Boolean)
        .join("\n");

      mkdirSync(dirname(input.outputPath), { recursive: true });
      await Bun.write(input.outputPath, html);
      return ok(input.outputPath);
    } catch (caught) {
      return err(caught instanceof Error ? caught.message : String(caught));
    }
  }
}
