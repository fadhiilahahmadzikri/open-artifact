import { ANTHROPIC_API_HOST } from "../shared/constants/security";

export class LocalAiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LocalAiUnavailableError";
  }
}

function isAnthropicUrl(input: RequestInfo | URL): boolean {
  try {
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const parsed = new URL(raw, window.location.href);
    return (
      parsed.hostname === ANTHROPIC_API_HOST || parsed.hostname.endsWith(`.${ANTHROPIC_API_HOST}`)
    );
  } catch {
    return false;
  }
}

export function installAiShim(
  allowNetwork: boolean,
  unavailableMessage: string,
  onAiUnavailable: () => void,
): void {
  const claudeApi = {
    async complete(): Promise<string> {
      onAiUnavailable();
      throw new LocalAiUnavailableError(unavailableMessage);
    },
  };

  Object.defineProperty(window, "claude", {
    value: claudeApi,
    configurable: true,
    writable: false,
  });

  const nativeFetch = window.fetch.bind(window);
  const guardedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (isAnthropicUrl(input)) {
      onAiUnavailable();
      throw new LocalAiUnavailableError(unavailableMessage);
    }
    if (!allowNetwork) {
      const target =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const parsed = new URL(target, window.location.href);
      const isLocalUri = parsed.protocol === "data:" || parsed.protocol === "blob:";
      if (!isLocalUri && parsed.origin !== window.location.origin) {
        throw new Error(
          `Network requests are blocked by default for local artifacts (${parsed.origin}). Enable "Allow network requests" in Permissions if you trust this file.`,
        );
      }
    }
    return nativeFetch(input, init);
  };
  Object.defineProperty(window, "fetch", {
    value: Object.assign(guardedFetch, {
      preconnect: (url: string | URL) => nativeFetch.preconnect(url),
    }),
    configurable: true,
    writable: true,
  });
}
