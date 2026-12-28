import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { SettingsStore, ThemeMode } from "../../application/ports/ports";
import type { AppConfig } from "../../shared/config/app-config";

interface SettingsPayload {
  readonly theme?: ThemeMode;
}

export class JsonSettingsStore implements SettingsStore {
  private readonly filePath: string;

  constructor(config: AppConfig) {
    this.filePath = config.settingsStateFile;
  }

  async getTheme(): Promise<ThemeMode> {
    if (!existsSync(this.filePath)) return "system";
    try {
      const parsed = (await Bun.file(this.filePath).json()) as SettingsPayload;
      if (parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system") {
        return parsed.theme;
      }
    } catch {
      // Fall back to system theme when settings file is unreadable.
    }
    return "system";
  }

  async setTheme(theme: ThemeMode): Promise<void> {
    mkdirSync(dirname(this.filePath), { recursive: true });
    await Bun.write(this.filePath, JSON.stringify({ theme }, null, 2));
  }
}
