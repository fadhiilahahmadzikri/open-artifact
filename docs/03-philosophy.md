# Design Philosophy

1. **A viewer, not a development environment.** No project, no config file, no terminal required.
   If a feature needs the user to understand bundlers, redesign the feature.
2. **Every artifact is untrusted.** A file from a friend gets the same treatment as a file from a
   stranger. Safety is the default; each relaxation is explicit and per artifact.
3. **Offline first.** The common case works on a plane. The network is an exception the user grants.
4. **Ask before downloading.** "On demand" never means "silently". Show what, which version, why.
5. **One behaviour, many doors.** Double-click, context menu and CLI call the same use case.
6. **Boring and reversible.** Per-user install, standard Windows mechanisms, clean uninstall.
7. **Fail loudly and helpfully.** Never a blank page. Every error says what to do next.
8. **Replaceable edges.** Bun, the browser and Tailwind sit behind ports. The domain knows none
   of them, so replacing one does not rewrite the product.
