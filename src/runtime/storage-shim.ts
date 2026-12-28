import { LOCAL_STORAGE_PREFIX } from "../shared/constants/security";

interface StorageGetResult {
  readonly key: string;
  readonly value: string;
  readonly shared: boolean;
}

interface StorageSetResult {
  readonly key: string;
  readonly value: string;
  readonly shared: boolean;
}

interface StorageDeleteResult {
  readonly key: string;
  readonly deleted: boolean;
  readonly shared: boolean;
}

interface StorageListResult {
  readonly keys: readonly string[];
  readonly prefix: string | undefined;
  readonly shared: boolean;
}

interface WindowStorageApi {
  get(key: string, shared?: boolean): Promise<StorageGetResult>;
  set(key: string, value: string, shared?: boolean): Promise<StorageSetResult>;
  delete(key: string, shared?: boolean): Promise<StorageDeleteResult>;
  list(prefix?: string, shared?: boolean): Promise<StorageListResult>;
}

export function installStorageShim(artifactId: string, onSharedUse: () => void): void {
  const scopePrefix = `${LOCAL_STORAGE_PREFIX}${artifactId}:`;
  const storageKey = (key: string, shared: boolean): string =>
    `${scopePrefix}${shared ? "shared:" : "private:"}${key}`;

  const api: WindowStorageApi = {
    async get(key, shared = false) {
      if (shared) onSharedUse();
      const fullKey = storageKey(key, shared);
      const value = window.localStorage.getItem(fullKey);
      if (value === null) {
        throw new Error(`Storage key not found: ${key}`);
      }
      return { key, value, shared };
    },
    async set(key, value, shared = false) {
      if (shared) onSharedUse();
      const fullKey = storageKey(key, shared);
      window.localStorage.setItem(fullKey, value);
      return { key, value, shared };
    },
    async delete(key, shared = false) {
      if (shared) onSharedUse();
      const fullKey = storageKey(key, shared);
      const existed = window.localStorage.getItem(fullKey) !== null;
      window.localStorage.removeItem(fullKey);
      return { key, deleted: existed, shared };
    },
    async list(prefix, shared = false) {
      if (shared) onSharedUse();
      const ns = `${scopePrefix}${shared ? "shared:" : "private:"}`;
      const keys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const rawKey = window.localStorage.key(i);
        if (!rawKey?.startsWith(ns)) continue;
        const userKey = rawKey.slice(ns.length);
        if (!prefix || userKey.startsWith(prefix)) {
          keys.push(userKey);
        }
      }
      keys.sort();
      return { keys, prefix, shared };
    },
  };

  Object.defineProperty(window, "storage", {
    value: api,
    configurable: true,
    writable: false,
  });
}
