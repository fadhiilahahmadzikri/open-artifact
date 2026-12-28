import { existsSync, type FSWatcher, watch } from "node:fs";
import type { FileWatcher } from "../../application/ports/ports";
import { WATCH_DEBOUNCE_MS } from "../../shared/constants/http";

export class FsFileWatcher implements FileWatcher {
  watch(filePath: string, onChange: () => void): Disposable {
    let closed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let activeWatcher: FSWatcher | null = null;

    const trigger = () => {
      if (closed) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!closed && existsSync(filePath)) {
          onChange();
        }
        // Re-attach watcher after atomic editor rename/save replaces the file handle.
        if (!closed && activeWatcher) {
          activeWatcher.close();
          attach();
        }
      }, WATCH_DEBOUNCE_MS);
    };

    const attach = () => {
      if (closed || !existsSync(filePath)) return;
      try {
        activeWatcher = watch(filePath, () => trigger());
      } catch {
        // Ignore transient lock errors during atomic writes.
      }
    };

    attach();

    return {
      [Symbol.dispose]() {
        closed = true;
        if (timer) clearTimeout(timer);
        activeWatcher?.close();
        activeWatcher = null;
      },
    };
  }
}
