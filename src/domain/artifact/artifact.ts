export type ArtifactId = string & { readonly __brand: "ArtifactId" };
export type BuildKey = string & { readonly __brand: "BuildKey" };
export type SourceKind = "jsx" | "tsx";

export interface Artifact {
  readonly id: ArtifactId;
  readonly absolutePath: string;
  readonly fileName: string;
  readonly kind: SourceKind;
  readonly source: string;
  readonly rawSizeBytes: number;
}
