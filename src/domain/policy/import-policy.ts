/**
 * Which import specifiers may an untrusted artifact use? Deny by default.
 * SECURITY: a package name followed by "/.." segments can read local files
 * through the bundler, so every path segment must start with a safe character.
 */
const VIRTUAL = /^@\/(components\/ui\/[a-z][a-z-]*|lib\/utils)$/;
const PACKAGE =
  /^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;

export type SpecifierVerdict = "virtual" | "package" | "rejected";

export function classifySpecifier(specifier: string): SpecifierVerdict {
  if (VIRTUAL.test(specifier)) return "virtual";
  return PACKAGE.test(specifier) ? "package" : "rejected";
}
