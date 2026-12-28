import { SUPPORTED_EXTENSIONS, UTF8_BOM } from "../../shared/constants/artifact";
import type { SourceKind } from "./artifact";

const OPENING_FENCE_RE = /^```[a-zA-Z0-9_-]*[ \t]*\r?\n/;
const CLOSING_FENCE_RE = /\r?\n```[ \t]*$/;

export function normalizeArtifactSource(raw: string): string {
  const withoutBom = raw.startsWith(UTF8_BOM) ? raw.slice(UTF8_BOM.length) : raw;
  const trimmed = withoutBom.trim();
  if (!trimmed.startsWith("```")) return withoutBom;
  const openMatch = OPENING_FENCE_RE.exec(trimmed);
  if (!openMatch) return withoutBom;
  const afterOpen = trimmed.slice(openMatch[0].length);
  if (!CLOSING_FENCE_RE.test(afterOpen)) return withoutBom;
  return afterOpen.replace(CLOSING_FENCE_RE, "");
}

export function detectSourceKind(filePath: string): SourceKind | null {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(SUPPORTED_EXTENSIONS[0])) return "jsx";
  if (lower.endsWith(SUPPORTED_EXTENSIONS[1])) return "tsx";
  return null;
}

export function extractFileName(filePath: string): string {
  const lastSep = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return lastSep >= 0 ? filePath.slice(lastSep + 1) : filePath;
}

export function replaceExtension(filePath: string, nextExtension: string): string {
  const lastDot = filePath.lastIndexOf(".");
  const lastSep = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  if (lastDot <= lastSep) return `${filePath}${nextExtension}`;
  return `${filePath.slice(0, lastDot)}${nextExtension}`;
}
