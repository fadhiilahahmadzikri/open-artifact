# Coding Standards

## Code
- TypeScript strict. No `any`, no non-null assertions.
- Named exports only (artifacts, not our code, use default exports).
- One use case per file. Aim for files under 200 lines and functions that do one thing.
- Expected failures return `Result`; exceptions mean bugs. Never swallow errors silently.
- Names say intent: `inspectPackages`, not `handleData`.
- Comments explain why. Security-relevant lines start with `SECURITY:`.

## Architecture
- `domain` imports nothing outside `domain` and `shared`.
- `application` depends on ports, never adapters.
- Adapters do not import other adapters; wiring happens in `main.ts`.
- `Bun.build()` on user code appears only in `bun-bundler.ts`.
- Spawn processes with argument arrays, never shell strings.

## Tests
- Unit: domain and use cases with in-memory fakes.
- Integration: real bundler, server and file system in temporary folders.
- Security: every new attack idea becomes a test first.
- Golden: fixtures render and match screenshots.

## Workflow
Conventional Commits, small pull requests, `bun run verify` before every push.
A new dependency needs a written reason, an exact version and an age of at least 14 days.
