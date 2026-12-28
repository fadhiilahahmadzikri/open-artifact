import { CSP_BASE_DIRECTIVES } from "../../shared/constants/security";

export interface ArtifactPermissions {
  readonly allowNetwork: boolean;
  readonly allowEval: boolean;
}

export const DEFAULT_ARTIFACT_PERMISSIONS: ArtifactPermissions = {
  allowNetwork: false,
  allowEval: false,
};

export function buildArtifactCsp(permissions: ArtifactPermissions): string {
  const directives: string[] = [...CSP_BASE_DIRECTIVES];
  if (permissions.allowEval) {
    const idx = directives.findIndex((d) => d.startsWith("script-src "));
    if (idx >= 0) directives[idx] = "script-src 'self' 'unsafe-eval'";
  }
  if (permissions.allowNetwork) {
    const replacements: Record<string, string> = {
      "img-src": "img-src 'self' https: http: data: blob:",
      "font-src": "font-src 'self' https: http: data:",
      "media-src": "media-src 'self' https: http: blob:",
      "connect-src": "connect-src 'self' https: http: blob: data:",
    };
    for (let i = 0; i < directives.length; i++) {
      const prefix = directives[i]?.split(" ")[0];
      if (prefix && replacements[prefix]) {
        directives[i] = replacements[prefix];
      }
    }
  }
  return directives.join("; ");
}
