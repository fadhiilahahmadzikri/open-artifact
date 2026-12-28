import { describe, expect, test } from "bun:test";
import { parseCliArgs } from "../../src/adapters/inbound/cli/cli-parser";

describe("parseCliArgs", () => {
  test("parses -f alias as open with default watch and browser", () => {
    expect(parseCliArgs(["-f", "./chart.jsx"])).toEqual({
      ok: true,
      value: {
        kind: "open",
        filePath: "./chart.jsx",
        appWindow: false,
        watch: true,
        openBrowser: true,
        fromShell: false,
      },
    });
  });

  test("parses launcher --from-shell -- forwarding with spaces", () => {
    expect(parseCliArgs(["open", "--from-shell", "--", "C:\\My Docs\\app card.tsx"])).toEqual({
      ok: true,
      value: {
        kind: "open",
        filePath: "C:\\My Docs\\app card.tsx",
        appWindow: false,
        watch: true,
        openBrowser: true,
        fromShell: true,
      },
    });
  });

  test("parses open flags --app-window --no-watch --no-browser", () => {
    expect(
      parseCliArgs(["open", "demo.tsx", "--app-window", "--no-watch", "--no-browser"]),
    ).toEqual({
      ok: true,
      value: {
        kind: "open",
        filePath: "demo.tsx",
        appWindow: true,
        watch: false,
        openBrowser: false,
        fromShell: false,
      },
    });
  });

  test("parses export with optional -o and --from-shell", () => {
    expect(parseCliArgs(["export", "--from-shell", "--", "a.tsx"])).toEqual({
      ok: true,
      value: { kind: "export", filePath: "a.tsx", fromShell: true },
    });
    expect(parseCliArgs(["export", "a.tsx", "-o", "out.html"])).toEqual({
      ok: true,
      value: { kind: "export", filePath: "a.tsx", outputPath: "out.html", fromShell: false },
    });
  });

  test("parses deps, daemon, doctor, version, and help", () => {
    expect(parseCliArgs(["deps", "list"])).toEqual({ ok: true, value: { kind: "deps-list" } });
    expect(parseCliArgs(["deps", "reset"])).toEqual({ ok: true, value: { kind: "deps-reset" } });
    expect(parseCliArgs(["daemon", "status"])).toEqual({
      ok: true,
      value: { kind: "daemon-status" },
    });
    expect(parseCliArgs(["daemon", "stop"])).toEqual({ ok: true, value: { kind: "daemon-stop" } });
    expect(parseCliArgs(["doctor"])).toEqual({ ok: true, value: { kind: "doctor" } });
    expect(parseCliArgs(["--version"])).toEqual({ ok: true, value: { kind: "version" } });
    expect(parseCliArgs(["--help"])).toEqual({ ok: true, value: { kind: "help" } });
  });

  test("returns error for invalid usage", () => {
    expect(parseCliArgs([]).ok).toBe(false);
    expect(parseCliArgs(["open"]).ok).toBe(false);
    expect(parseCliArgs(["unknown-cmd"]).ok).toBe(false);
  });
});
