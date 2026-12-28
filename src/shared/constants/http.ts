export const LOOPBACK_HOST = "127.0.0.1";
export const URL_SCHEME_HTTP = "http://";
export const URL_SCHEME_HTTPS = "https://";
export const SVG_XML_NAMESPACE = "http://www.w3.org/2000/svg";
export const ARTIFACT_HOST_PREFIX = "a-";
export const LOCALHOST_DOMAIN = "localhost";
export const CONTROL_HOST_LABEL = "control";
export const CONTROL_HOST_NAME = `${CONTROL_HOST_LABEL}.${LOCALHOST_DOMAIN}`;

export const DAEMON_IDLE_TIMEOUT_MS = 10 * 60 * 1000;
export const DAEMON_STARTUP_TIMEOUT_MS = 15_000;
export const DAEMON_POLL_INTERVAL_MS = 100;
export const WATCH_DEBOUNCE_MS = 120;
export const CONSENT_WAIT_TIMEOUT_MS = 5 * 60 * 1000;

export const HTTP_HEADERS = {
  HOST: "host",
  ORIGIN: "origin",
  AUTHORIZATION: "authorization",
  BEARER_PREFIX: "Bearer ",
  CONTENT_TYPE: "content-type",
  CSP: "content-security-policy",
  CACHE_CONTROL: "cache-control",
  NO_STORE: "no-store",
} as const;

export const MIME_TYPES = {
  HTML: "text/html; charset=utf-8",
  JS: "application/javascript; charset=utf-8",
  CSS: "text/css; charset=utf-8",
  JSON: "application/json; charset=utf-8",
  TEXT: "text/plain; charset=utf-8",
  SSE: "text/event-stream; charset=utf-8",
} as const;

export const PREVIEW_ROUTES = {
  INDEX: "/",
  APP_JS: "/_oa/app.js",
  APP_CSS: "/_oa/app.css",
  COMPAT_CSS: "/_oa/compat.css",
  TAILWIND_JS: "/_oa/tailwind.js",
  ERROR_VIEW_JS: "/_oa/error-view.js",
  EVENTS: "/_oa/events",
} as const;

export const CONTROL_ROUTES = {
  CONSENT: "/consent",
  CONSENT_DECIDE: "/consent/decide",
  CONSENT_STATUS: "/consent/status",
  PERMISSIONS: "/permissions",
  PERMISSIONS_UPDATE: "/permissions/update",
  ERROR: "/error",
  CONTROL_CSS: "/_oa/control.css",
  CONTROL_JS: "/_oa/control.js",
  API_OPEN: "/api/open",
  API_EXPORT: "/api/export",
  API_STOP: "/api/stop",
  API_STATUS: "/api/status",
  API_PERMISSIONS: "/api/permissions",
} as const;

export const SSE_EVENTS = {
  CONNECTED: "connected",
  RELOAD: "reload",
  BUILD_ERROR: "build-error",
} as const;
