/**
 * CapyDeploy Decky Plugin
 * Receive games from your PC and create Steam shortcuts in gaming mode.
 */

import { ButtonItem, definePlugin, PanelSection, PanelSectionRow, showModal, staticClasses } from "@decky/ui";
import { useState, useEffect, useRef, VFC } from "react";

import { useAgent } from "./hooks/useAgent";
import StatusPanel from "./components/StatusPanel";
import AuthorizedHubs from "./components/AuthorizedHubs";
import InstalledGames from "./components/InstalledGames";
import ProgressPanel from "./components/ProgressPanel";
import UpdatePanel from "./components/UpdatePanel";
import CheckForUpdatesRow from "./components/CheckForUpdatesRow";
import ReportProblemModal from "./components/ReportProblemModal";
import CapyIcon from "./components/CapyIcon";
import { getThemeCSS } from "./styles/theme";
import {
  registerUICallbacks,
  unregisterUICallbacks,
  startBackgroundPolling,
  stopBackgroundPolling,
  brandToast,
} from "./eventPoller";
import { call } from "@decky/api";
import { checkForPluginUpdate } from "./updater";
import type { OperationEvent, UploadProgress } from "./types";
import { removeConsoleHook } from "./consoleHook";
import contextMenuPatch, { getLibraryContextMenu, initWrapperPath } from "./patches/contextMenuPatch";

// Import mascot
import mascotUrl from "../assets/mascot.gif";

// ── Update notice ──────────────────────────────────────────────────────────

const NOTIFIED_KEY = "capydeploy:update-notified";

/** Toasts once per new version; the panel shows the Update button. */
async function notifyIfUpdateAvailable() {
  try {
    const status = await call<[], { version: string }>("get_status");
    const update = await checkForPluginUpdate(status.version);
    if (!update || localStorage.getItem(NOTIFIED_KEY) === update.latestVersion) return;
    localStorage.setItem(NOTIFIED_KEY, update.latestVersion);
    brandToast({
      title: `CapyDeploy ${update.latestVersion} available`,
      body: "Open CapyDeploy in the Quick Access menu to update.",
    });
  } catch (e) {
    console.warn("[CapyDeploy] update notice failed:", e);
  }
}

// ── React UI component ─────────────────────────────────────────────────────

const CapyDeployPanel: VFC = () => {
  const [currentOperation, setCurrentOperation] = useState<OperationEvent | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [gamesRefresh, setGamesRefresh] = useState(0);
  const operationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    enabled, setEnabled, status, pairingCode, setPairingCode, refreshStatus,
    lockoutRemaining, setLockoutRemaining, resetLockout,
    setTelemetryEnabled, setTelemetryInterval, setConsoleLogEnabled,
  } = useAgent();

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const timer = setInterval(() => {
      setLockoutRemaining((prev: number) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutRemaining > 0]);

  // Register UI callbacks so background poller can update React state
  useEffect(() => {
    registerUICallbacks({
      onOperation: (event) => {
        setCurrentOperation(event);
        if (event.status === "complete") {
          setGamesRefresh((n) => n + 1);
          // Clear previous timeout if exists
          if (operationTimeoutRef.current) {
            clearTimeout(operationTimeoutRef.current);
          }
          operationTimeoutRef.current = setTimeout(() => setCurrentOperation(null), 5000);
        }
      },
      onProgress: (progress) => setUploadProgress(progress),
      onPairingCode: (code) => setPairingCode(code),
      onPairingClear: () => setPairingCode(null),
      onPairingLocked: (remaining) => setLockoutRemaining(remaining),
      onRefreshStatus: () => refreshStatus(),
    });

    return () => {
      unregisterUICallbacks();
      // Cleanup timeout on unmount
      if (operationTimeoutRef.current) {
        clearTimeout(operationTimeoutRef.current);
      }
    };
  }, [setPairingCode, refreshStatus]);

  return (
    <div id="capydeploy-wrap">
      <style>{getThemeCSS()}</style>

      {/* Header with mascot */}
      <div className="cd-header">
        <div className="cd-mascot-wrap">
          <img src={mascotUrl} alt="CapyDeploy" />
        </div>
        <div>
          <div className="cd-title">CapyDeploy</div>
          <div className="cd-subtitle">Receive games from the Hub</div>
        </div>
      </div>

      <UpdatePanel currentVersion={status?.version ?? null} />

      {/* Always visible, whether or not an update is available. */}
      <PanelSection>
        <CheckForUpdatesRow currentVersion={status?.version ?? null} />
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => showModal(<ReportProblemModal />)}>
            Report a problem
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <StatusPanel
        enabled={enabled}
        onEnabledChange={setEnabled}
        connected={status?.connected ?? false}
        hubName={status?.hubName ?? null}
        pairingCode={pairingCode}
        lockoutRemaining={lockoutRemaining}
        onResetLockout={resetLockout}
        agentName={status?.agentName ?? "CapyDeploy Agent"}
        platform={status?.platform ?? "linux"}
        version={status?.version ?? "0.1.0"}
        port={status?.port ?? null}
        ip={status?.ip ?? null}
        installPath={status?.installPath ?? "~/Games"}
        onRefresh={refreshStatus}
        telemetryEnabled={status?.telemetryEnabled ?? false}
        telemetryInterval={status?.telemetryInterval ?? 2}
        onTelemetryEnabledChange={setTelemetryEnabled}
        onTelemetryIntervalChange={setTelemetryInterval}
        consoleLogEnabled={status?.consoleLogEnabled ?? false}
        onConsoleLogEnabledChange={setConsoleLogEnabled}
      />

      <AuthorizedHubs enabled={enabled} />

      <InstalledGames installPath={status?.installPath ?? ""} refreshTrigger={gamesRefresh} />

      <ProgressPanel operation={currentOperation} uploadProgress={uploadProgress} />
    </div>
  );
};

export default definePlugin(() => {
  startBackgroundPolling();

  // Cache wrapper path (async, but fast — just one backend call).
  initWrapperPath();

  // Let the user know about a newer release without opening the panel.
  const updateNoticeTimer = setTimeout(notifyIfUpdateAvailable, 15_000);

  // Patch the game context menu (lazy lookup, first call resolves the component).
  const menuPatches = contextMenuPatch(getLibraryContextMenu());

  return {
    titleView: <div className={staticClasses.Title}>CapyDeploy</div>,
    content: <CapyDeployPanel />,
    icon: <CapyIcon />,
    onDismount() {
      clearTimeout(updateNoticeTimer);
      menuPatches?.unpatch();
      removeConsoleHook();
      stopBackgroundPolling();
    },
  };
});
