import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import type {
  BuildCache,
  Bundle,
  ContentHasher,
  PackMetadataReader,
} from "../../application/ports/ports";
import type { BuildKey } from "../../domain/artifact/artifact";
import type { AppConfig } from "../../shared/config/app-config";

const APP_JS_FILE = "app.js";
const APP_CSS_FILE = "app.css";

export class FsBuildCache implements BuildCache {
  private readonly config: AppConfig;

  constructor(config: AppConfig) {
    this.config = config;
  }

  async get(key: BuildKey): Promise<Bundle | null> {
    const dir = join(this.config.cacheDir, key);
    const jsPath = join(dir, APP_JS_FILE);
    const cssPath = join(dir, APP_CSS_FILE);
    if (!existsSync(jsPath)) return null;
    const js = await Bun.file(jsPath).text();
    const css = existsSync(cssPath) ? await Bun.file(cssPath).text() : "";
    return { js, css };
  }

  async set(key: BuildKey, bundle: Bundle): Promise<void> {
    const dir = join(this.config.cacheDir, key);
    mkdirSync(dir, { recursive: true });
    await Bun.write(join(dir, APP_JS_FILE), bundle.js);
    await Bun.write(join(dir, APP_CSS_FILE), bundle.css);
  }

  async clear(): Promise<void> {
    rmSync(this.config.cacheDir, { recursive: true, force: true });
  }
}

export class FsPackMetadataReader implements PackMetadataReader {
  private readonly config: AppConfig;
  private readonly hasher: ContentHasher;

  constructor(config: AppConfig, hasher?: ContentHasher) {
    this.config = config;
    this.hasher = hasher ?? {
      hash(value: string): string {
        const h = new Bun.CryptoHasher("sha256");
        h.update(value);
        return h.digest("hex");
      },
    };
  }

  async readPackLockHash(): Promise<string> {
    const readIfPresent = async (path: string): Promise<string> =>
      existsSync(path) ? Bun.file(path).text() : "";
    const [lockText, pkgText, runtimeText, compatCssText] = await Promise.all([
      readIfPresent(this.config.bunLockPath),
      readIfPresent(this.config.packageJsonPath),
      readIfPresent(this.config.hostRuntimePath),
      readIfPresent(this.config.compatCssPath),
    ]);
    return this.hasher.hash(`${pkgText}\n${lockText}\n${runtimeText}\n${compatCssText}`);
  }
}
