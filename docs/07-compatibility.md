# Compatibility

## 1. Packs
A pack is a folder with a lockfile, shims and CSS. v1.0 ships `claude`. Versions follow what
Claude artifacts commonly import; confirm them against real fixtures.

- **Core (in the installer):** react 18.3.1, react-dom, lucide-react 0.383.0, recharts 2, lodash,
  d3, papaparse, chart.js, clsx, tailwind-merge, class-variance-authority, Tailwind runtime.
- **On demand (`on-demand.json`):** @tensorflow/tfjs, mammoth, mathjs, three 0.128.0, tone.
- **Excel:** the `xlsx` package on the npm registry is not maintained there. Decide on a source
  (SheetJS publishes on its own CDN) before adding it.

## 2. Shims
| Import or global | v1.0 behaviour |
|---|---|
| `@/components/ui/*` | Vendored shadcn/ui components in `shims/` (to be added; start with card, button, input, tabs, badge, alert) |
| `@/lib/utils` | `cn()` (included) |
| `window.storage` | Local storage, per artifact. `get/set/delete/list`; `get` rejects on a missing key; `shared` data stays local and is labelled so |
| `window.claude`, Anthropic API calls | Clear "not available locally" notice |
| `window.fs` | Not available |
| Platform-injected globals (for example Gemini Canvas Firebase config) | Not provided in v1.0 |

## 3. Tailwind
The v4 browser runtime plus `compat.css` approximates v3-era artifacts. Known differences remain,
for example some shadow, rounding and ring utilities changed scale or name in v4. Compare golden
screenshots; if they differ materially, add a v3 adapter behind the same port.

## 4. Fixtures
Collect at least 10 real artifacts (charts, forms, games, dashboards, one with shadcn) in
`tests/fixtures`. Every compatibility bug adds a fixture.
