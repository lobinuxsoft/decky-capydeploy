/**
 * Background event polling and SteamClient operation handlers.
 * Runs even when the QAM panel is closed.
 */

import { showModal } from "@decky/ui";
import { call, toaster } from "@decky/api";
import type { ToastNotification } from "@decky/api";

import type { ShortcutConfig } from "./hooks/useAgent";
import { ProgressModalContent, progressState } from "./components/ProgressPanel";
import ConfirmActionModal from "./components/ConfirmActionModal";
import PairingCodeModal from "./components/PairingCodeModal";
import type { OperationEvent, UploadProgress } from "./types";
import { installConsoleHook, removeConsoleHook } from "./consoleHook";

// Import mascot for branded toasts
import mascotUrl from "../assets/mascot.gif";

// Asset types for SetCustomArtworkForApp. These are its only real slots: there
// is no icon slot, and 4 lands on top of 3 and wipes the landscape (#271).
// Icons go through the backend instead: {appid}_icon file + shortcuts.vdf.
const ASSET_TYPE = {
  grid_p: 0, // Portrait grid / Capsule (600x900)
  hero: 1,   // Hero (1920x620)
  logo: 2,   // Logo
  grid_l: 3, // Landscape grid / Wide Capsule (920x430)
};

// ── UI callback registry (React registers when panel is open) ──────────────

export interface UICallbacks {
  onOperation?: (event: OperationEvent) => void;
  onProgress?: (progress: UploadProgress) => void;
  onPairingCode?: (code: string) => void;
  onPairingClear?: () => void;
  onPairingLocked?: (remainingSeconds: number) => void;
  onRefreshStatus?: () => void;
}

let _uiCallbacks: UICallbacks = {};

export function registerUICallbacks(cbs: UICallbacks) {
  _uiCallbacks = cbs;
}

export function unregisterUICallbacks() {
  _uiCallbacks = {};
}

// ── Branded toast helper ────────────────────────────────────────────────────

const toastLogo = (
  <img
    src={mascotUrl}
    style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
  />
);

export function brandToast(opts: { title: string; body: string }) {
  toaster.toast({ ...opts, logo: toastLogo });
}

// ── Background handlers for SteamClient operations ─────────────────────────

async function handleCreateShortcut(config: ShortcutConfig) {
  try {
    const appId = await SteamClient.Apps.AddShortcut(
      config.name,
      config.exe,
      config.startDir,
      ""
    );

    if (appId) {
      SteamClient.Apps.SetShortcutName(appId, config.name);

      // Set Proton for Windows executables (Decky always runs on Linux)
      if (config.exe.toLowerCase().endsWith(".exe")) {
        try {
          SteamClient.Apps.SpecifyCompatTool(appId, "proton_experimental");
        } catch (e) {
          console.warn("Failed to set Proton:", e);
        }
      }

      await call<[string, number], void>("register_shortcut", config.name, appId);

      // Apply artwork (backend sends {data: base64, format: "png"|"jpg"})
      if (config.artwork) {
        const artworkEntries: [{ data: string; format: string } | undefined, number][] = [
          [config.artwork.grid, ASSET_TYPE.grid_p],
          [config.artwork.hero, ASSET_TYPE.hero],
          [config.artwork.logo, ASSET_TYPE.logo],
          [config.artwork.banner, ASSET_TYPE.grid_l],
        ];
        for (const [art, assetType] of artworkEntries) {
          if (art?.data) {
            try {
              await SteamClient.Apps.ClearCustomArtworkForApp(appId, assetType);
              await new Promise(r => setTimeout(r, 500));
              await SteamClient.Apps.SetCustomArtworkForApp(
                appId,
                art.data,
                "png",
                assetType
              );

              // Force default logo position to prevent invisible logos
              if (assetType === ASSET_TYPE.logo) {
                const appOverview = window.appStore?.GetAppOverviewByAppID(appId);
                if (appOverview) {
                  await window.appDetailsStore?.SaveCustomLogoPosition(appOverview as any, {
                    pinnedPosition: "BottomLeft",
                    nWidthPct: 50,
                    nHeightPct: 50,
                  });
                }
              }
            } catch (e) {
              console.error(`Failed to apply artwork (type ${assetType}):`, e);
            }
          }
        }

      }

      // Icons: backend writes {appid}_icon and sets it in shortcuts.vdf.
      // A URL is downloaded there directly (no base64 round-trip); a local
      // icon sent by the Hub arrives as base64 in config.artwork.icon.
      if (config.iconUrl) {
        try {
          await call<[number, string], boolean>(
            "set_shortcut_icon_from_url",
            appId,
            config.iconUrl
          );
        } catch (e) {
          console.error("Failed to set shortcut icon:", e);
        }
      } else if (config.artwork?.icon?.data) {
        try {
          await call<[number, string, string], boolean>(
            "set_shortcut_icon",
            appId,
            config.artwork.icon.data,
            config.artwork.icon.format
          );
        } catch (e) {
          console.error("Failed to set shortcut icon:", e);
        }
      }

    }
  } catch (e) {
    console.error("Failed to create shortcut:", e);
    brandToast({ title: "Shortcut error", body: String(e) });
  }
}

function handleRemoveShortcut(appId: number) {
  try {
    SteamClient.Apps.RemoveShortcut(appId);
  } catch (e) {
    console.error("Failed to remove shortcut:", e);
  }
}

interface UpdateArtworkEvent {
  appId: number;
  artworkType: string;
  data: string;
  format: string;
}

async function handleUpdateArtwork(event: UpdateArtworkEvent) {
  const { appId, artworkType, data } = event;

  const typeMap: Record<string, number> = {
    grid: ASSET_TYPE.grid_p,
    banner: ASSET_TYPE.grid_l,
    hero: ASSET_TYPE.hero,
    logo: ASSET_TYPE.logo,
  };

  // The backend already applied the icon through shortcuts.vdf.
  if (artworkType === "icon") return;

  const assetType = typeMap[artworkType];
  if (assetType === undefined) {
    console.error(`Unknown artwork type: ${artworkType}`);
    return;
  }

  try {
    await SteamClient.Apps.ClearCustomArtworkForApp(appId, assetType);
    await new Promise(r => setTimeout(r, 500));
    await SteamClient.Apps.SetCustomArtworkForApp(appId, data, "png", assetType);

    if (assetType === ASSET_TYPE.logo) {
      const appOverview = window.appStore?.GetAppOverviewByAppID(appId);
      if (appOverview) {
        await window.appDetailsStore?.SaveCustomLogoPosition(appOverview as any, {
          pinnedPosition: "BottomLeft",
          nWidthPct: 50,
          nHeightPct: 50,
        });
      }
    }
  } catch (e) {
    console.error(`Failed to update artwork (${artworkType}) for appId ${appId}:`, e);
  }
}

// ── Progress modal management ──────────────────────────────────────────────

let progressModalHandle: { Close: () => void } | null = null;
let pairingModalHandle: { Close: () => void } | null = null;
let recoveryToastHandle: ToastNotification | null = null;
let closingModalProgrammatically = false;

function dismissRecoveryToast() {
  if (recoveryToastHandle) {
    recoveryToastHandle.dismiss();
    recoveryToastHandle = null;
  }
}

function handleUserDismissProgressModal() {
  // Ignore callbacks triggered by our own Close() calls.
  if (closingModalProgrammatically) return;

  progressModalHandle = null;

  const op = progressState.operation;
  // Only surface the recovery toast while the transfer is still running.
  if (!op || op.status === "complete" || op.status === "error") return;

  dismissRecoveryToast();
  recoveryToastHandle = toaster.toast({
    title: op.type === "install" ? "Transfer in progress" : "Removal in progress",
    body: `${op.gameName} — tap to show progress`,
    logo: toastLogo,
    duration: 10_000,
    expiration: 24 * 60 * 60 * 1000,
    showNewIndicator: true,
    onClick: () => {
      dismissRecoveryToast();
      showProgressModal();
    },
  });
}

function showProgressModal() {
  if (!progressModalHandle) {
    progressModalHandle = showModal(
      <ProgressModalContent onUserDismiss={handleUserDismissProgressModal} />
    );
  }
  // Modal is visible again — no need for the recovery toast.
  dismissRecoveryToast();
}

function closeProgressModal(delay = 3000) {
  setTimeout(() => {
    closingModalProgrammatically = true;
    progressModalHandle?.Close();
    progressModalHandle = null;
    closingModalProgrammatically = false;
    dismissRecoveryToast();
  }, delay);
}

// ── Game lifecycle monitoring ───────────────────────────────────────────────

import { removeWrapperFromLaunchOptions, activeGameLogs } from "./patches/contextMenuPatch";

let lifecycleUnregister: (() => void) | null = null;

function startGameLifecycleMonitoring() {
  if (lifecycleUnregister) return;
  try {
    const { unregister } = SteamClient.GameSessions.RegisterForAppLifetimeNotifications(
      (notif: { unAppID: number; bRunning: boolean }) => {
        // When a logged game stops, strip the wrapper from its launch options.
        if (!notif.bRunning && activeGameLogs.has(notif.unAppID)) {
          removeWrapperFromLaunchOptions(notif.unAppID);
        }
        call("game_lifecycle_event", notif.unAppID, notif.bRunning).catch((e: unknown) =>
          console.error("Failed to report game lifecycle:", e)
        );
      }
    );
    lifecycleUnregister = unregister;
  } catch (e) {
    console.error("Failed to register game lifecycle monitoring:", e);
  }
}

function stopGameLifecycleMonitoring() {
  if (lifecycleUnregister) {
    lifecycleUnregister();
    lifecycleUnregister = null;
  }
}

// ── Centralized background polling (runs even when panel is closed) ────────

let bgPollInterval: ReturnType<typeof setInterval> | null = null;

async function pollAllEvents() {
  try {
    // ── SteamClient operations (critical, drain full queue) ──

    let shortcutEvent;
    do {
      shortcutEvent = await call<[string], { timestamp: number; data: ShortcutConfig } | null>(
        "get_event",
        "create_shortcut"
      );
      if (shortcutEvent?.data) {
        handleCreateShortcut(shortcutEvent.data);
      }
    } while (shortcutEvent?.data);

    let removeEvent;
    do {
      removeEvent = await call<[string], { timestamp: number; data: { appId: number } } | null>(
        "get_event",
        "remove_shortcut"
      );
      if (removeEvent?.data) {
        handleRemoveShortcut(removeEvent.data.appId);
      }
    } while (removeEvent?.data);

    // ── Artwork updates (apply via SteamClient for instant visibility) ──

    let artworkEvent;
    do {
      artworkEvent = await call<[string], { timestamp: number; data: UpdateArtworkEvent } | null>(
        "get_event",
        "update_artwork"
      );
      if (artworkEvent?.data) {
        handleUpdateArtwork(artworkEvent.data);
      }
    } while (artworkEvent?.data);

    // ── Operation events (drain queue: toasts always, UI state when panel open) ──

    let opEvent;
    do {
      opEvent = await call<[string], { timestamp: number; data: OperationEvent } | null>(
        "get_event",
        "operation_event"
      );
      if (opEvent?.data) {
        const event = opEvent.data;
        _uiCallbacks.onOperation?.(event);

        if (event.status === "start") {
          progressState.update(event, null);
          showProgressModal();
        } else if (event.status === "complete") {
          progressState.update(event, null);
          closeProgressModal();
          brandToast({
            title: event.type === "install" ? "Game installed!" : "Game removed",
            body: event.gameName,
          });
        } else if (event.status === "error") {
          progressState.update(event, null);
          closeProgressModal(5000);
          brandToast({
            title: "Error",
            body: `${event.gameName}: ${event.message}`,
          });
        } else {
          progressState.update(event, progressState.progress);
        }
      }
    } while (opEvent?.data);

    // ── Upload progress (overwrite-based, only latest matters) ──

    const progressEvent = await call<[string], { timestamp: number; data: UploadProgress } | null>(
      "get_event",
      "upload_progress"
    );
    if (progressEvent?.data) {
      _uiCallbacks.onProgress?.(progressEvent.data);
      progressState.update(progressState.operation, progressEvent.data);
    }

    // ── Pairing code (drain queue) ──

    let pairingEvent;
    do {
      pairingEvent = await call<[string], { timestamp: number; data: { code: string } } | null>(
        "get_event",
        "pairing_code"
      );
      if (pairingEvent?.data) {
        const code = pairingEvent.data.code;
        _uiCallbacks.onPairingCode?.(code);
        pairingModalHandle = showModal(<PairingCodeModal code={code} />);
      }
    } while (pairingEvent?.data);

    // ── Pairing success (drain queue) ──

    let pairingSuccess;
    do {
      pairingSuccess = await call<[string], { timestamp: number; data: object } | null>(
        "get_event",
        "pairing_success"
      );
      if (pairingSuccess?.data) {
        pairingModalHandle?.Close();
        pairingModalHandle = null;
        _uiCallbacks.onPairingClear?.();
        _uiCallbacks.onRefreshStatus?.();
        brandToast({
          title: "Hub linked!",
          body: "Pairing successful",
        });
      }
    } while (pairingSuccess?.data);

    // ── Pairing locked out (drain queue) ──

    let pairingLocked;
    do {
      pairingLocked = await call<[string], { timestamp: number; data: { remainingSeconds: number } } | null>(
        "get_event",
        "pairing_locked"
      );
      if (pairingLocked?.data) {
        pairingModalHandle?.Close();
        pairingModalHandle = null;
        _uiCallbacks.onPairingClear?.();
        _uiCallbacks.onPairingLocked?.(pairingLocked.data.remainingSeconds);
        brandToast({
          title: "Pairing locked",
          body: "Too many failed attempts",
        });
      }
    } while (pairingLocked?.data);

    // ── Hub connection state changes (drain queue) ──

    let hubConnected;
    do {
      hubConnected = await call<[string], { timestamp: number; data: object } | null>(
        "get_event",
        "hub_connected"
      );
      if (hubConnected?.data) {
        _uiCallbacks.onRefreshStatus?.();
      }
    } while (hubConnected?.data);

    let hubDisconnected;
    do {
      hubDisconnected = await call<[string], { timestamp: number; data: object } | null>(
        "get_event",
        "hub_disconnected"
      );
      if (hubDisconnected?.data) {
        _uiCallbacks.onRefreshStatus?.();
      }
    } while (hubDisconnected?.data);

    // ── mDNS lifecycle (watcher tells us when IP/port becomes valid or goes away) ──
    //
    // Drain all three events together. If multiple are pending (e.g. the
    // poller was paused while the panel was closed), only the toast for
    // the *most recent* transition is shown — older state toasts are
    // suppressed so the user doesn't see a "Waiting" toast after the
    // service is already ready.
    const [mdnsRegistered, mdnsUnregistered, mdnsWaiting] = await Promise.all([
      call<[string], { timestamp: number; data: { ip?: string; port?: number } } | null>(
        "get_event", "mdns_registered"
      ),
      call<[string], { timestamp: number; data: object } | null>(
        "get_event", "mdns_unregistered"
      ),
      call<[string], { timestamp: number; data: object } | null>(
        "get_event", "mdns_waiting"
      ),
    ]);

    const mdnsTransitions = [
      mdnsRegistered ? { kind: "registered" as const, ts: mdnsRegistered.timestamp, data: mdnsRegistered.data } : null,
      mdnsUnregistered ? { kind: "unregistered" as const, ts: mdnsUnregistered.timestamp, data: mdnsUnregistered.data } : null,
      mdnsWaiting ? { kind: "waiting" as const, ts: mdnsWaiting.timestamp, data: mdnsWaiting.data } : null,
    ].filter((t): t is NonNullable<typeof t> => t !== null);

    if (mdnsTransitions.length > 0) {
      _uiCallbacks.onRefreshStatus?.();
      // Pick the most recent transition; that is the current state of the world.
      const latest = mdnsTransitions.reduce((a, b) => (b.ts > a.ts ? b : a));
      if (latest.kind === "registered") {
        const { ip, port } = latest.data as { ip?: string; port?: number };
        if (ip && port) {
          brandToast({
            title: "CapyDeploy ready",
            body: `Listening at ${ip}:${port}`,
          });
        }
      } else if (latest.kind === "waiting") {
        brandToast({
          title: "CapyDeploy",
          body: "Waiting for network…",
        });
      }
      // 'unregistered' is silent: it only fires when toggling off or
      // before a re-register on IP change — both of which are immediately
      // followed by another transition that carries the user-facing toast.
    }

    // ── Server error (queue-based, show modal) ──

    let serverError;
    do {
      serverError = await call<[string], { timestamp: number; data: { message: string } } | null>(
        "get_event",
        "server_error"
      );
      if (serverError?.data) {
        showModal(
          <ConfirmActionModal
            title="Server Error"
            description={`${serverError.data.message}\n\nTry reinstalling the plugin or check the logs.`}
            confirmText="OK"
            onConfirm={() => {}}
          />
        );
      }
    } while (serverError?.data);

    // ── Console log hook toggle (backend tells us to install/remove JS hook) ──

    let consoleToggle;
    do {
      consoleToggle = await call<[string], { timestamp: number; data: { enabled: boolean } } | null>(
        "get_event",
        "console_log_toggle"
      );
      if (consoleToggle?.data) {
        if (consoleToggle.data.enabled) {
          installConsoleHook();
        } else {
          removeConsoleHook();
        }
      }
    } while (consoleToggle?.data);

  } catch (e) {
    console.error("Background poll error:", e);
  }
}

export function startBackgroundPolling() {
  if (!bgPollInterval) {
    bgPollInterval = setInterval(pollAllEvents, 1000);
    startGameLifecycleMonitoring();
  }
}

export function stopBackgroundPolling() {
  if (bgPollInterval) {
    clearInterval(bgPollInterval);
    bgPollInterval = null;
  }
  stopGameLifecycleMonitoring();
}
