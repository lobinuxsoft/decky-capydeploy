import { describe, expect, test } from "bun:test";
import { buildReport, qrPath } from "../src/report";

const INFO = { pluginVersion: "1.4.3", deckyVersion: "v3.2.0", os: "SteamOS 3.7.22", device: "Valve Galileo" };

describe("buildReport", () => {
  test("fills the bug form of the main repository", () => {
    const { environment, url } = buildReport(INFO);
    expect(environment).toBe(
      "- CapyDeploy plugin: 1.4.3\n- Decky Loader: v3.2.0\n- OS: SteamOS 3.7.22\n- Device: Valve Galileo",
    );
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe("https://github.com/lobinuxsoft/capydeploy/issues/new");
    expect(Object.fromEntries(parsed.searchParams)).toEqual({
      template: "bug_report.yml",
      component: "decky-plugin (Gaming mode)",
      environment,
    });
  });

  test("skips facts that couldn't be read", () => {
    expect(buildReport({ ...INFO, deckyVersion: "", device: " " }).environment).toBe(
      "- CapyDeploy plugin: 1.4.3\n- OS: SteamOS 3.7.22",
    );
  });

  test("keeps each value on one plain, short line", () => {
    const { environment } = buildReport({ ...INFO, os: "Evil\n## @someone <img>", device: "x".repeat(500) });
    expect(environment.split("\n")).toHaveLength(4);
    expect(environment).toContain("- OS: Evil someone img\n");
    expect(environment).toEndWith(`- Device: ${"x".repeat(80)}`);
  });

  test("still opens the form when the backend doesn't answer", () => {
    const { environment, url } = buildReport(null);
    expect(environment).toBe("");
    expect(new URL(url).searchParams.has("environment")).toBe(false);
  });
});

describe("qrPath", () => {
  test("draws a square code with its quiet zone", () => {
    const { size, path } = qrPath(buildReport(INFO).url);
    // A QR code has 17 + 4n modules per side, plus 4 of quiet zone around it.
    expect((size - 8 - 17) % 4).toBe(0);
    expect(path.startsWith("M4 4h1v1h-1z")).toBe(true);
    // Few enough modules to scan from a handheld's screen.
    expect(size).toBeLessThanOrEqual(80);
  });
});
