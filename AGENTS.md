# Instructions for the AI coding agent

Build **OpenArtifact**: a Windows tool that opens single-file React artifacts in the browser.

## Read in this order
`docs/03` philosophy → `01` requirements → `04` architecture → `06` security → `05` stack →
`09` plan. Use `02`, `07`, `08`, `10` as you reach those topics.

## What already exists
- Implemented and tested on Linux: import policy, Bun bundler adapter, security and
  architecture tests, `Result` type.
- Drafted, never run: launcher, installer script, PowerShell scripts, CI workflow.
- `src/main.ts` is a stub. Ports are sketched in `src/application/ports/ports.ts`; refine them.

## Hard rules (never break these; ask the owner if one blocks you)
1. Never remove `macros: false`, the import jail or a security test.
2. Never run `Bun.build()` on user code outside `bun-bundler.ts`.
3. Never compile without `autoloadDotenv: false` and `autoloadBunfig: false`.
4. Never install a package without consent, `--ignore-scripts` and the release-age limit.
5. Never serve on anything but loopback, or put consent UI on an artifact origin.
6. Never upgrade Bun or a pack version without saying so and running all tests.
7. Do not invent Windows behaviour. If you cannot test it, say so.

## Commands
```
bun install
bun run verify      # type check, lint, tests
bun run build       # dist/open-artifact.exe
```

## How to work
Take one phase from `docs/09` at a time. Write the failing test first. At the end of a phase,
report what passed, what failed and what you could not verify, then stop for review.
