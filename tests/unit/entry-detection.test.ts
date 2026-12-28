import { describe, expect, test } from "bun:test";
import { resolveEntryExport } from "../../src/domain/artifact/entry-detection";

describe("resolveEntryExport", () => {
  test("prefers default function export", () => {
    const fn = () => null;
    const other = () => null;
    expect(resolveEntryExport({ default: fn, Helper: other })).toEqual({
      kind: "component",
      component: fn,
      exportName: "default",
    });
  });

  test("selects single PascalCase export when default is missing", () => {
    const Dashboard = () => null;
    const helper = () => 42;
    expect(resolveEntryExport({ Dashboard, helper })).toEqual({
      kind: "component",
      component: Dashboard,
      exportName: "Dashboard",
    });
  });

  test("prefers App among multiple PascalCase exports when default is missing", () => {
    const App = () => null;
    const Sidebar = () => null;
    expect(resolveEntryExport({ App, Sidebar })).toEqual({
      kind: "component",
      component: App,
      exportName: "App",
    });
  });

  test("returns ambiguous when multiple non-App PascalCase exports exist", () => {
    const ChartA = () => null;
    const ChartB = () => null;
    expect(resolveEntryExport({ ChartA, ChartB })).toEqual({
      kind: "ambiguous",
      candidates: ["ChartA", "ChartB"],
    });
  });

  test("returns self-mount when module exports no components", () => {
    expect(resolveEntryExport({ VERSION: "1.0" })).toEqual({ kind: "self-mount" });
  });
});
