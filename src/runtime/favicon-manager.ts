import { BRAND_LOGO_DATA_URI } from "../shared/constants/logo";

const FALLBACK_ATTR = "data-oa-fallback";

function isSafeFaviconUrl(candidate: string, allowNetwork: boolean): boolean {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("data:image/")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (!allowNetwork) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function findArtifactIconLink(): HTMLLinkElement | null {
  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]');
  for (const link of links) {
    if (!link.hasAttribute(FALLBACK_ATTR) && link.getAttribute("href")) {
      return link;
    }
  }
  return null;
}

function removeFallbackIcon(): void {
  const existing = document.head.querySelectorAll(`link[${FALLBACK_ATTR}="true"]`);
  for (const el of existing) {
    el.remove();
  }
}

function attachFallbackIcon(): void {
  if (findArtifactIconLink()) return;
  if (document.head.querySelector(`link[${FALLBACK_ATTR}="true"]`)) return;
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = BRAND_LOGO_DATA_URI;
  link.setAttribute(FALLBACK_ATTR, "true");
  document.head.appendChild(link);
}

export function installArtifactFavicon(
  moduleExports: Record<string, unknown>,
  allowNetwork: boolean,
): void {
  const exportedIcon =
    typeof moduleExports.favicon === "string"
      ? moduleExports.favicon
      : typeof moduleExports.icon === "string"
        ? moduleExports.icon
        : null;

  if (exportedIcon && isSafeFaviconUrl(exportedIcon, allowNetwork) && !findArtifactIconLink()) {
    removeFallbackIcon();
    const link = document.createElement("link");
    link.rel = "icon";
    link.href = exportedIcon.trim();
    document.head.appendChild(link);
    return;
  }

  const observer = new MutationObserver(() => {
    if (findArtifactIconLink()) {
      removeFallbackIcon();
    }
  });
  observer.observe(document.head, { childList: true, subtree: true, attributes: true });

  // Wait briefly so mounted React effects injecting <link rel="icon"> take precedence first.
  window.setTimeout(() => {
    if (!findArtifactIconLink()) {
      attachFallbackIcon();
    }
  }, 50);
}

export function installFallbackFaviconOnly(): void {
  attachFallbackIcon();
}
