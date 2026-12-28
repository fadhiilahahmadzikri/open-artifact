# Security

## 1. Threat model
The artifact author is hostile. Assets: the user's files, the ability to run programs, the local
network, and the OpenArtifact control API.

## 2. Build time (runs with the user's full rights)
| Threat | Control |
|---|---|
| Bun macros execute code | `macros: false` on the only `Bun.build()` call; canary test |
| Importing local files into the bundle | Deny-by-default `import-policy.ts`; only the copied artifact is staged |
| Config beside the artifact (`bunfig.toml`, `.env`, `tsconfig.json`) | Autoload disabled at compile time; artifact copied to staging; working folder is never the artifact's |
| Malicious package install scripts | `--ignore-scripts`, always |
| Freshly published malicious version | 14-day minimum release age; exact pins; lockfile |
| Typosquatted package name | Consent screen with exact name, version and date |

`macros: false` is **not declared in bun-types 1.4.5**. Treat it as fragile: if the canary test
fails after an upgrade, do not ship. Also scan CSS `url()` and `@import` if folder artifacts
arrive in v1.1.

## 3. Run time (browser)
- Bind to `127.0.0.1` only, on a random port.
- Each artifact has its own origin `http://a-<id>.localhost:<port>`, so storage is isolated.
- Consent and control pages live on `http://control.localhost:<port>`. An artifact must never be
  able to approve its own download: require a CSRF token it cannot read, check `Origin`, and send
  `frame-ancestors 'none'`.
- Reject requests whose `Host` header is not an expected name (DNS rebinding).
- The control API requires the bearer token from `daemon.json`. Send no CORS headers.
- Default CSP for artifact pages:
```
default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:;
connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
```
- "Allow network" and "allow eval" are separate, per-artifact, off by default.

## 4. Residual risks (state them to users)
- A CSP does not stop an artifact from navigating the tab to another site.
- An approved package runs in the browser page with the artifact's permissions.
- An exported HTML file has no server headers. Add the CSP as a `<meta>` tag, and remind the
  sender that it contains whatever the artifact contains.
- A fake login form is still a fake login form. Show a "local artifact" banner.
