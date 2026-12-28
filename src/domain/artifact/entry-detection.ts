const PASCAL_CASE_RE = /^[A-Z][A-Za-z0-9]*$/;
const PREFERRED_COMPONENT_NAME = "App";

export type EntryResolution =
  | { readonly kind: "component"; readonly component: unknown; readonly exportName: string }
  | { readonly kind: "ambiguous"; readonly candidates: readonly string[] }
  | { readonly kind: "self-mount" };

export function findPascalCaseExports(exportRecord: Record<string, unknown>): readonly string[] {
  return Object.keys(exportRecord).filter(
    (key) => PASCAL_CASE_RE.test(key) && typeof exportRecord[key] === "function",
  );
}

export function resolveEntryExport(exportRecord: Record<string, unknown>): EntryResolution {
  if (typeof exportRecord.default === "function") {
    return { kind: "component", component: exportRecord.default, exportName: "default" };
  }
  const candidates = findPascalCaseExports(exportRecord);
  if (candidates.length === 1) {
    const [only] = candidates;
    if (only) {
      return { kind: "component", component: exportRecord[only], exportName: only };
    }
  }
  if (candidates.length > 1) {
    if (candidates.includes(PREFERRED_COMPONENT_NAME)) {
      return {
        kind: "component",
        component: exportRecord[PREFERRED_COMPONENT_NAME],
        exportName: PREFERRED_COMPONENT_NAME,
      };
    }
    return { kind: "ambiguous", candidates };
  }
  return { kind: "self-mount" };
}
