export const UI_MESSAGES = {
  LOCAL_ARTIFACT_LABEL: "Local artifact",
  LOCAL_AI_UNAVAILABLE: "This artifact needs an online AI service that is not available locally.",
  SHARED_STORAGE_LOCAL_NOTICE: "Shared storage stays local to this browser.",
  EMPTY_RENDER_HINT:
    "Nothing rendered. Export a default component, one named PascalCase component, or mount into #root.",
  AMBIGUOUS_EXPORT_TITLE: "Multiple components exported",
  AMBIGUOUS_EXPORT_HINT:
    "This file exports multiple components with no default export. Add `export default` or keep one PascalCase component.",
  COPY_FOR_AI_BUTTON: "Copy for AI",
  COPIED_FEEDBACK: "Copied error and fix prompt",
  COPY_FAILED_FEEDBACK: "Clipboard copy blocked. Select and copy the error text below.",
  COPY_FOR_AI_PROMPT_HEADER:
    "Fix this React artifact file so it builds and renders cleanly without changing its intended behaviour.",
  CONSENT_PAGE_TITLE: "Package install permission",
  CONSENT_SUBTITLE:
    "This artifact requests packages not included in the offline core pack. Nothing is downloaded until you approve.",
  CONSENT_EMPTY_STATE: "No packages require approval for this artifact.",
  CONSENT_LOADING_STATE: "Installing pinned packages without install scripts...",
  CONSENT_REFUSED_STATE: "Installation refused. No packages were downloaded.",
  CONSENT_APPROVE_ACTION: "Approve and install",
  CONSENT_REFUSE_ACTION: "Refuse",
  EXPORT_REMINDER_BANNER:
    "Self-contained export. Share only with recipients you trust with the content of this file.",
  ALLOW_NETWORK_LABEL: "Allow network requests",
  ALLOW_EVAL_LABEL: "Allow dynamic eval",
  PERMISSIONS_BUTTON_LABEL: "Permissions",
  PERMISSIONS_PAGE_TITLE: "Artifact permissions",
  PERMISSIONS_SAVED: "Permissions saved. The artifact tab has been reloaded.",
  PERMISSIONS_SAVE_FAILED: "Could not update permissions.",
  PERMISSIONS_SAVE_BUTTON: "Save and reload preview",
  PERMISSIONS_RETURN_LINK: "Return to artifact",
  REQUEST_FAILED: "Request failed.",
  THEME_TOGGLE_LABEL: "Theme",
  BUILD_ERROR_TITLE: "Could not build artifact",
  RUNTIME_ERROR_TITLE: "Artifact runtime error",
  SHELL_ERROR_TITLE: "Could not open artifact",
  FILE_NOT_FOUND_MESSAGE: "Artifact file was not found.",
  UNSUPPORTED_FILE_MESSAGE: "Only .jsx and .tsx files are supported.",
  FILE_TOO_LARGE_MESSAGE: "Artifact exceeds the 2 MiB size limit.",
} as const;

export const CLI_HELP_TEXT = [
  "OpenArtifact - open single-file React artifacts in your browser",
  "",
  "Usage:",
  "  open-artifact -f <file>",
  "  open-artifact open <file> [--app-window] [--no-watch] [--no-browser]",
  "  open-artifact export <file> [-o <out.html>]",
  "  open-artifact deps list | reset",
  "  open-artifact daemon status | stop",
  "  open-artifact doctor",
  "  open-artifact --version | --help",
].join("\n");
