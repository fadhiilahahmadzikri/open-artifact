import type { ContentHasher } from "../../application/ports/ports";

export class BunCryptoHasher implements ContentHasher {
  hash(value: string): string {
    const hasher = new Bun.CryptoHasher("sha256");
    hasher.update(value);
    return hasher.digest("hex");
  }
}
