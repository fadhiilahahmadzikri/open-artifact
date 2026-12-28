import { describe, expect, test } from "bun:test";
import {
  collectPackageNames,
  extractPackageName,
  partitionSpecifiers,
} from "../../src/domain/dependency/dependency";

describe("extractPackageName", () => {
  test("extracts unscoped and scoped package roots", () => {
    expect(extractPackageName("react")).toBe("react");
    expect(extractPackageName("react-dom/client")).toBe("react-dom");
    expect(extractPackageName("lodash/debounce")).toBe("lodash");
    expect(extractPackageName("@tensorflow/tfjs")).toBe("@tensorflow/tfjs");
    expect(extractPackageName("@radix-ui/react-tabs/dist/index")).toBe("@radix-ui/react-tabs");
  });
});

describe("partitionSpecifiers", () => {
  test("separates virtual shims, unique package names, and rejected specifiers", () => {
    const plan = partitionSpecifiers([
      "react",
      "react-dom/client",
      "@/components/ui/button",
      "@/lib/utils",
      "node:fs",
      "../secret.txt",
      "three/examples/jsm/controls/OrbitControls",
    ]);
    expect(plan.virtual).toEqual(["@/components/ui/button", "@/lib/utils"]);
    expect(plan.packages).toEqual(["react", "react-dom", "three"]);
    expect(plan.rejected).toEqual(["node:fs", "../secret.txt"]);
  });

  test("collectPackageNames deduplicates sorted package roots", () => {
    expect(collectPackageNames(["lodash/get", "lodash/set", "clsx"])).toEqual(["lodash", "clsx"]);
  });
});
