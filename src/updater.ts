/**
 * Self-update from GitHub Releases.
 *
 * Checks the latest release of this repo and, on request, hands the
 * CapyDeploy.zip URL and its SHA-256 to Decky Loader's own install flow
 * (`utilities/install_plugin`, update mode). Decky shows its confirmation
 * dialog, verifies the hash, replaces the plugin and reloads it.
 */

import { fetchNoCors } from "@decky/api";

export const RELEASES_API =
  "https://api.github.com/repos/lobinuxsoft/decky-capydeploy/releases/latest";
/** Must match `name` in plugin.json — Decky installs into that folder. */
export const PLUGIN_NAME = "CapyDeploy";
/** Asset uploaded by the release-please workflow. */
export const PLUGIN_ASSET = "CapyDeploy.zip";
/** Decky Loader's PluginInstallType.UPDATE. */
const INSTALL_TYPE_UPDATE = 2;

const CHECK_TTL_MS = 6 * 60 * 60 * 1000;

export interface GithubAsset {
  name: string;
  browser_download_url: string;
  size?: number;
  digest?: string | null;
}

export interface GithubRelease {
  tag_name: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GithubAsset[];
}

export interface PluginUpdate {
  currentVersion: string;
  latestVersion: string;
  downloadUrl: string;
  sha256: string;
  releaseUrl: string;
}

/** Parses `v1.2.3` / `1.2.3` into numbers. Pre-release tags are rejected. */
export function parseVersion(raw: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/i.exec(raw.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function isNewer(latest: string, current: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

/** Extracts the hex from a GitHub asset digest (`sha256:<hex>`). */
export function sha256FromDigest(digest: string | null | undefined): string | null {
  const match = /^sha256:([0-9a-f]{64})$/i.exec((digest ?? "").trim());
  return match ? match[1].toLowerCase() : null;
}

/**
 * Returns the update offered by `release`, or null when it is not newer,
 * is a draft/prerelease, its zip is not uploaded yet (release-please
 * publishes the release before the build job attaches the zip), or it has
 * no digest to verify against.
 */
export function evaluateRelease(release: GithubRelease, current: string): PluginUpdate | null {
  if (release.draft || release.prerelease) return null;
  if (!isNewer(release.tag_name, current)) return null;
  const asset = (release.assets ?? []).find((a) => a.name === PLUGIN_ASSET);
  if (!asset || !asset.browser_download_url.startsWith("https://")) return null;
  const sha256 = sha256FromDigest(asset.digest);
  if (!sha256) return null;
  const latest = parseVersion(release.tag_name)!;
  return {
    currentVersion: current,
    latestVersion: latest.join("."),
    downloadUrl: asset.browser_download_url,
    sha256,
    releaseUrl: release.html_url ?? "",
  };
}

/** Outcome of a check, as shown to the user after a manual check. */
export type CheckOutcome =
  | { kind: "available"; update: PluginUpdate }
  | { kind: "up-to-date" }
  /** A newer release exists but its zip or digest is not uploaded yet. */
  | { kind: "not-ready"; latestVersion: string };

/** Classifies the latest release for a manual check. */
export function classifyRelease(release: GithubRelease, current: string): CheckOutcome {
  const update = evaluateRelease(release, current);
  if (update) return { kind: "available", update };
  if (!release.draft && !release.prerelease && isNewer(release.tag_name, current)) {
    return { kind: "not-ready", latestVersion: parseVersion(release.tag_name)!.join(".") };
  }
  return { kind: "up-to-date" };
}

/** Fetches the latest release from GitHub. Throws on network or HTTP errors. */
export async function fetchLatestRelease(): Promise<GithubRelease> {
  const res = await fetchNoCors(RELEASES_API, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`GitHub answered HTTP ${res.status}`);
  return (await res.json()) as GithubRelease;
}

let cache: { at: number; current: string; result: PluginUpdate | null } | null = null;

/** Checks GitHub (cached for 6 hours). Never throws; returns null on error. */
export async function checkForPluginUpdate(current: string, force = false): Promise<PluginUpdate | null> {
  if (!force && cache && cache.current === current && Date.now() - cache.at < CHECK_TTL_MS) {
    return cache.result;
  }
  try {
    const result = evaluateRelease(await fetchLatestRelease(), current);
    cache = { at: Date.now(), current, result };
    return result;
  } catch (e) {
    console.warn("[CapyDeploy] update check failed:", e);
    return cache?.result ?? null;
  }
}

/**
 * Manual check: skips the cache and reports every outcome, errors included.
 * Refreshes the cache so the update panel and the toast agree with it.
 */
export async function checkForPluginUpdateNow(current: string): Promise<CheckOutcome> {
  const outcome = classifyRelease(await fetchLatestRelease(), current);
  cache = {
    at: Date.now(),
    current,
    result: outcome.kind === "available" ? outcome.update : null,
  };
  return outcome;
}

// ── Shared state for the update panel and the "Check for updates" button ──

export type ManualCheckState =
  | { kind: "idle" }
  | { kind: "checking" }
  | CheckOutcome
  | { kind: "error"; message: string };

export interface UpdateState {
  /** Update offered in the panel at the top, if any. */
  update: PluginUpdate | null;
  manual: ManualCheckState;
}

let state: UpdateState = { update: null, manual: { kind: "idle" } };
const listeners = new Set<() => void>();

function setState(next: Partial<UpdateState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

export function getUpdateState(): UpdateState {
  return state;
}

export function subscribeUpdateState(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Background check (cached): only ever shows a newer version. */
export async function autoCheckForUpdate(current: string): Promise<void> {
  const update = await checkForPluginUpdate(current);
  setState({ update });
}

/** User-requested check: always ends in a visible result. */
export async function manualCheckForUpdate(current: string): Promise<void> {
  if (state.manual.kind === "checking") return;
  setState({ manual: { kind: "checking" } });
  try {
    const outcome = await checkForPluginUpdateNow(current);
    setState({
      manual: outcome,
      update: outcome.kind === "available" ? outcome.update : null,
    });
  } catch (e) {
    console.warn("[CapyDeploy] manual update check failed:", e);
    setState({ manual: { kind: "error", message: e instanceof Error ? e.message : String(e) } });
  }
}

interface DeckyBackendLike {
  call: (route: string, ...args: unknown[]) => Promise<unknown>;
}

/** True when Decky Loader exposes the install route we rely on. */
export function canSelfUpdate(): boolean {
  return typeof (window as unknown as { DeckyBackend?: DeckyBackendLike }).DeckyBackend?.call === "function";
}

/**
 * Asks Decky Loader to install the update. Decky shows its own
 * confirmation modal; nothing is replaced until the user accepts it.
 */
export async function requestPluginUpdate(update: PluginUpdate): Promise<void> {
  const backend = (window as unknown as { DeckyBackend?: DeckyBackendLike }).DeckyBackend;
  if (!backend) throw new Error("Decky Loader install API not available");
  await backend.call(
    "utilities/install_plugin",
    update.downloadUrl,
    PLUGIN_NAME,
    update.latestVersion,
    update.sha256,
    INSTALL_TYPE_UPDATE,
  );
}
