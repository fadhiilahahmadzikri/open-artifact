import { describe, expect, test } from "bun:test";
import {
  detectSourceKind,
  extractFileName,
  normalizeArtifactSource,
} from "../../src/domain/artifact/normalize-source";

describe("normalizeArtifactSource", () => {
  test("strips UTF-8 BOM from source", () => {
    const input = "\uFEFFexport default function App() { return <div />; }";
    expect(normalizeArtifactSource(input)).toBe(
      "export default function App() { return <div />; }",
    );
  });

  test("unwraps surrounding markdown tsx fence with BOM", () => {
    const input = [
      "\uFEFF```tsx",
      "export default function Card() {",
      "  return <div>Hello</div>;",
      "}",
      "```",
      "",
    ].join("\n");
    expect(normalizeArtifactSource(input)).toBe(
      ["export default function Card() {", "  return <div>Hello</div>;", "}"].join("\n"),
    );
  });

  test("unwraps jsx fence with leading and trailing blank lines", () => {
    const input = "\n  ```jsx\nconst X = () => <span />;\nexport default X;\n```  \r\n";
    expect(normalizeArtifactSource(input)).toBe("const X = () => <span />;\nexport default X;");
  });

  test("leaves ordinary code containing backticks untouched", () => {
    const input = "const msg = `hello`;\nexport default function App() { return <p>{msg}</p>; }";
    expect(normalizeArtifactSource(input)).toBe(input);
  });
});

describe("detectSourceKind", () => {
  test("recognizes .jsx and .tsx case-insensitively", () => {
    expect(detectSourceKind("C:\\Users\\Ada\\chart.JSX")).toBe("jsx");
    expect(detectSourceKind("/tmp/dashboard.tsx")).toBe("tsx");
    expect(detectSourceKind("notes.md")).toBeNull();
    expect(detectSourceKind("script.ts")).toBeNull();
  });
});

describe("extractFileName", () => {
  test("handles both Windows backslashes and POSIX slashes", () => {
    expect(extractFileName("C:\\Users\\Ada\\My Artifact.tsx")).toBe("My Artifact.tsx");
    expect(extractFileName("/tmp/sample.jsx")).toBe("sample.jsx");
    expect(extractFileName("plain.tsx")).toBe("plain.tsx");
  });
});
