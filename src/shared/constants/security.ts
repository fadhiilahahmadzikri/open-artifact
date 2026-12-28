export const MINIMUM_RELEASE_AGE_SECONDS = 1209600;
export const BUN_BE_BUN_ENV_KEY = "BUN_BE_BUN";
export const BUN_BE_BUN_ENV_VALUE = "1";

export const BUN_ADD_FLAGS = {
  EXACT: "--exact",
  IGNORE_SCRIPTS: "--ignore-scripts",
  MINIMUM_RELEASE_AGE: "--minimum-release-age",
} as const;

export const CSP_BASE_DIRECTIVES = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self' blob: data:",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
] as const;

export const CSP_CONTROL_DIRECTIVES = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'self'",
] as const;

export const CSP_EXPORT_STATIC_PREFIX = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "media-src blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
] as const;

export const ANTHROPIC_API_HOST = "api.anthropic.com";
export const LOCAL_STORAGE_PREFIX = "oa_storage:";
export const THEME_STORAGE_KEY = "oa_theme_preference";
