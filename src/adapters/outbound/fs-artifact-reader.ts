import { realpathSync, statSync } from "node:fs";
import { resolve } from "node:path";
import type {
  ArtifactReadError,
  ArtifactReader,
  ContentHasher,
} from "../../application/ports/ports";
import type { Artifact, ArtifactId } from "../../domain/artifact/artifact";
import {
  detectSourceKind,
  extractFileName,
  normalizeArtifactSource,
} from "../../domain/artifact/normalize-source";
import { MAX_ARTIFACT_BYTES } from "../../shared/constants/artifact";
import { err, ok, type Result } from "../../shared/result";

export class FsArtifactReader implements ArtifactReader {
  private readonly hasher: ContentHasher;

  constructor(hasher: ContentHasher) {
    this.hasher = hasher;
  }

  async read(filePath: string): Promise<Result<Artifact, ArtifactReadError>> {
    const resolved = resolve(filePath);
    let realPath = resolved;
    let sizeBytes = 0;

    try {
      const stat = statSync(resolved);
      if (!stat.isFile()) return err("not-found");
      sizeBytes = stat.size;
      realPath = realpathSync(resolved);
    } catch {
      return err("not-found");
    }

    const kind = detectSourceKind(realPath);
    if (!kind) return err("unsupported");

    if (sizeBytes > MAX_ARTIFACT_BYTES) {
      return err("too-large");
    }

    const raw = await Bun.file(realPath).text();
    const normalized = normalizeArtifactSource(raw);
    const id = this.hasher.hash(realPath.toLowerCase()).slice(0, 16) as ArtifactId;

    return ok({
      id,
      absolutePath: realPath,
      fileName: extractFileName(realPath),
      kind,
      source: normalized,
      rawSizeBytes: sizeBytes,
    });
  }
}
