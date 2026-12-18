import { describe, expect, mock, test } from "bun:test";

// @decky/api talks to the loader at runtime; stub it for unit tests.
mock.module("@decky/api", () => ({ fetchNoCors: async () => new Response("{}") }));

const { classifyRelease, evaluateRelease, isNewer, parseVersion, sha256FromDigest, PLUGIN_ASSET } = await import(
  "../src/updater"
);

const HASH = "43989c6a879141a57dc980f9811db796cdb8ac6f465d54b2bee29a6f81cada63";

function release(tag: string, assets = [zip()]) {
  return { tag_name: tag, html_url: "https://github.com/x", draft: false, prerelease: false, assets };
}

function zip(digest: string | null = `sha256:${HASH}`, url = "https://github.com/o/r/releases/download/v1.3.0/CapyDeploy.zip") {
  return { name: PLUGIN_ASSET, browser_download_url: url, size: 1, digest };
}

describe("versions", () => {
  test("parses with and without prefix", () => {
    expect(parseVersion("v1.2.3")).toEqual([1, 2, 3]);
    expect(parseVersion(" 1.2.3 ")).toEqual([1, 2, 3]);
    expect(parseVersion("1.2.3-beta.1")).toBeNull();
    expect(parseVersion("dev")).toBeNull();
  });

  test("compares numerically", () => {
    expect(isNewer("v1.10.0", "1.9.9")).toBe(true);
    expect(isNewer("v1.2.2", "1.2.2")).toBe(false);
    expect(isNewer("v1.2.1", "1.2.2")).toBe(false);
    expect(isNewer("v2.0.0", "dev")).toBe(false);
  });
});

describe("evaluateRelease", () => {
  test("offers a newer release with its hash", () => {
    expect(evaluateRelease(release("v1.3.0"), "1.2.2")).toEqual({
      currentVersion: "1.2.2",
      latestVersion: "1.3.0",
      downloadUrl: "https://github.com/o/r/releases/download/v1.3.0/CapyDeploy.zip",
      sha256: HASH,
      releaseUrl: "https://github.com/x",
    });
  });

  test("ignores same, older, draft and prerelease", () => {
    expect(evaluateRelease(release("v1.2.2"), "1.2.2")).toBeNull();
    expect(evaluateRelease(release("v1.0.0"), "1.2.2")).toBeNull();
    expect(evaluateRelease({ ...release("v9.0.0"), draft: true }, "1.2.2")).toBeNull();
    expect(evaluateRelease({ ...release("v9.0.0"), prerelease: true }, "1.2.2")).toBeNull();
  });

  test("waits until the zip is uploaded", () => {
    expect(evaluateRelease(release("v1.3.0", []), "1.2.2")).toBeNull();
  });

  test("requires a digest and an https URL", () => {
    expect(evaluateRelease(release("v1.3.0", [zip(null)]), "1.2.2")).toBeNull();
    expect(evaluateRelease(release("v1.3.0", [zip(`sha256:${HASH}`, "http://evil/CapyDeploy.zip")]), "1.2.2")).toBeNull();
  });

  test("digest parsing", () => {
    expect(sha256FromDigest(`sha256:${HASH.toUpperCase()}`)).toBe(HASH);
    expect(sha256FromDigest("sha512:abc")).toBeNull();
    expect(sha256FromDigest(undefined)).toBeNull();
  });
});

describe("classifyRelease (manual check)", () => {
  test("reports an installable update", () => {
    const outcome = classifyRelease(release("v1.4.0"), "1.3.0");
    expect(outcome.kind).toBe("available");
  });

  test("reports up to date for same or older", () => {
    expect(classifyRelease(release("v1.3.0"), "1.3.0")).toEqual({ kind: "up-to-date" });
    expect(classifyRelease(release("v1.2.0"), "1.3.0")).toEqual({ kind: "up-to-date" });
    expect(classifyRelease({ ...release("v9.0.0"), prerelease: true }, "1.3.0")).toEqual({ kind: "up-to-date" });
  });

  test("reports a newer release whose zip is not uploaded yet", () => {
    expect(classifyRelease(release("v1.4.0", []), "1.3.0")).toEqual({ kind: "not-ready", latestVersion: "1.4.0" });
    expect(classifyRelease(release("v1.4.0", [zip(null)]), "1.3.0")).toEqual({ kind: "not-ready", latestVersion: "1.4.0" });
  });
});
