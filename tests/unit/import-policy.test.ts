import { describe, expect, test } from "bun:test";
import { classifySpecifier } from "../../src/domain/policy/import-policy";

describe("classifySpecifier", () => {
  test("accepts vendored virtual shims", () => {
    expect(classifySpecifier("@/lib/utils")).toBe("virtual");
    expect(classifySpecifier("@/components/ui/button")).toBe("virtual");
    expect(classifySpecifier("@/components/ui/card")).toBe("virtual");
  });

  test("accepts package and scoped package subpath imports", () => {
    expect(classifySpecifier("react")).toBe("package");
    expect(classifySpecifier("lucide-react")).toBe("package");
    expect(classifySpecifier("lodash/debounce")).toBe("package");
    expect(classifySpecifier("@tensorflow/tfjs")).toBe("package");
  });

  test("rejects relative, absolute, node, bun, url, and traversal specifiers", () => {
    expect(classifySpecifier("./evil")).toBe("rejected");
    expect(classifySpecifier("../secret.txt")).toBe("rejected");
    expect(classifySpecifier("C:\\secret.txt")).toBe("rejected");
    expect(classifySpecifier("node:fs")).toBe("rejected");
    expect(classifySpecifier("bun:sqlite")).toBe("rejected");
    expect(classifySpecifier("https://evil.example/mod.js")).toBe("rejected");
    expect(classifySpecifier("pkg/../../secret.txt")).toBe("rejected");
    expect(classifySpecifier("@/components/ui/../../secret")).toBe("rejected");
  });
});
