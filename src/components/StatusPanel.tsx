/**
 * StatusPanel - Main panel showing connection status and controls.
 * Matches the Linux Agent UI with full status information.
 */

import {
  PanelSection,
  PanelSectionRow,
  ToggleField,
  Field,
  Focusable,
  showModal,
} from "@decky/ui";
import { call, openFilePicker } from "@decky/api";
import { VFC } from "react";
import CheckForUpdatesRow from "./CheckForUpdatesRow";
import {
  FaPlug,
  FaPlugCircleXmark,
  FaNetworkWired,
  FaComputer,
  FaFolder,
  FaFolderOpen,
  FaCircleInfo,
  FaPen,
  FaKey,
  FaChevronDown,
  FaChevronRight,
  FaChartLine,
  FaTerminal,
  FaLock,
  FaLockOpen,
} from "react-icons/fa6";
import { colors } from "../styles/theme";
import { usePanelState } from "../hooks/usePanelState";
import NameEditModal from "./NameEditModal";

// FileSelectionType enum from @decky/api
const FileSelectionType = {
  FILE: 0,
  FOLDER: 1,
} as const;

interface StatusPanelProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  connected: boolean;
  hubName: string | null;
  pairingCode: string | null;
  lockoutRemaining: number;
  onResetLockout: () => void;
  agentName: string;
  platform: string;
  version: string;
  port: number | null;
  ip: string | null;
  installPath: string;
  onRefresh: () => void;
  telemetryEnabled: boolean;
  telemetryInterval: number;
  onTelemetryEnabledChange: (enabled: boolean) => void;
  onTelemetryIntervalChange: (seconds: number) => void;
  consoleLogEnabled: boolean;
  onConsoleLogEnabledChange: (enabled: boolean) => void;
}

const INTERVAL_OPTIONS = [1, 2, 3, 5, 10];

const StatusPanel: VFC<StatusPanelProps> = ({
  enabled,
  onEnabledChange,
  connected,
  hubName,
  pairingCode,
  lockoutRemaining,
  onResetLockout,
  agentName,
  platform,
  version,
  port,
  ip,
  installPath,
  onRefresh,
  telemetryEnabled,
  telemetryInterval,
  onTelemetryEnabledChange,
  onTelemetryIntervalChange,
  consoleLogEnabled,
  onConsoleLogEnabledChange,
}) => {
  // Collapsible section states (persisted across panel close/open)
  const [statusExpanded, toggleStatus] = usePanelState("status");
  const [infoExpanded, toggleInfo] = usePanelState("info");
  const [telemetryExpanded, toggleTelemetry] = usePanelState("telemetry", false);
  const [consoleLogExpanded, toggleConsoleLog] = usePanelState("consolelog", false);
  const handleCycleInterval = () => {
    const idx = INTERVAL_OPTIONS.indexOf(telemetryInterval);
    const next = INTERVAL_OPTIONS[(idx + 1) % INTERVAL_OPTIONS.length];
    onTelemetryIntervalChange(next);
  };

  const handleEditName = () => {
    showModal(<NameEditModal currentName={agentName} onSaved={onRefresh} />);
  };

  const handleSelectFolder = async () => {
    try {
      const result = await openFilePicker(
        FileSelectionType.FOLDER,
        installPath || "/home",
        false, // includeFiles
        true,  // includeFolders
      );
      if (result?.path) {
        await call<[string], void>("set_install_path", result.path);
        onRefresh();
      }
    } catch (e) {
      console.error("Failed to select folder:", e);
    }
  };

  const getPlatformDisplay = (p: string): string => {
    const platforms: Record<string, string> = {
      steamdeck: "Steam Deck",
      bazzite: "Bazzite",
      chimeraos: "ChimeraOS",
      linux: "Linux",
      windows: "Windows",
    };
    return platforms[p.toLowerCase()] || p;
  };

  return (
    <>
      <div className="cd-section">
        <div className="cd-section-title" onClick={toggleStatus}>
          {statusExpanded ? <FaChevronDown size={10} color={colors.primary} /> : <FaChevronRight size={10} color={colors.disabled} />}
          Status
        </div>
        {statusExpanded && (
          <PanelSection>
            <PanelSectionRow>
              <ToggleField
                label="Enable CapyDeploy"
                description="Receive games from the Hub"
                checked={enabled}
                onChange={onEnabledChange}
              />
            </PanelSectionRow>

            {enabled && (
              <>
                <PanelSectionRow>
                  <Field
                    label="Connection"
                    icon={
                      connected ? (
                        <FaPlug color={colors.capy} />
                      ) : (
                        <FaPlugCircleXmark color={colors.destructive} />
                      )
                    }
                  >
                    <Focusable style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className={connected ? "cd-status-connected" : "cd-status-disconnected"}>
                        {connected && <span className="cd-pulse" />}
                        {connected ? "Connected" : "Waiting for Hub..."}
                      </span>
                    </Focusable>
                  </Field>
                </PanelSectionRow>

                {connected && hubName && (
                  <PanelSectionRow>
                    <Field label="Connected Hub">
                      <span className="cd-text-primary">{hubName}</span>
                    </Field>
                  </PanelSectionRow>
                )}

                {ip && port ? (
                  <>
                    <PanelSectionRow>
                      <Field label="IP" icon={<FaNetworkWired color={colors.capy} />}>
                        <span className="cd-mono">{ip}</span>
                      </Field>
                    </PanelSectionRow>
                    <PanelSectionRow>
                      <Field label="Port">
                        <span className="cd-mono">{port}</span>
                      </Field>
                    </PanelSectionRow>
                  </>
                ) : (
                  <PanelSectionRow>
                    <Field label="Network" icon={<FaNetworkWired color={colors.disabled} />}>
                      <span className="cd-text-disabled">Waiting for network…</span>
                    </Field>
                  </PanelSectionRow>
                )}

                {lockoutRemaining > 0 && (
                  <PanelSectionRow>
                    <Field
                      label="Pairing locked"
                      description="Too many failed attempts"
                      icon={<FaLock color={colors.destructive} />}
                    >
                      <Focusable style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className="cd-mono" style={{ color: colors.destructive }}>
                          {Math.floor(lockoutRemaining / 60)}:{String(lockoutRemaining % 60).padStart(2, "0")}
                        </span>
                      </Focusable>
                    </Field>
                  </PanelSectionRow>
                )}

                {lockoutRemaining > 0 && (
                  <PanelSectionRow>
                    <Field
                      label="Reset lockout"
                      description="Allow pairing again"
                      icon={<FaLockOpen color={colors.capy} />}
                      onClick={onResetLockout}
                    >
                      <span className="cd-text-primary">Reset</span>
                    </Field>
                  </PanelSectionRow>
                )}

                {pairingCode && lockoutRemaining <= 0 && (
                  <PanelSectionRow>
                    <Field
                      label="Pairing code"
                      description="Enter this code in the Hub"
                      icon={<FaKey color={colors.capy} />}
                    >
                      <span className="cd-pairing-code">
                        {pairingCode}
                      </span>
                    </Field>
                  </PanelSectionRow>
                )}
              </>
            )}
          </PanelSection>
        )}
      </div>

      <div className="cd-section">
        <div className="cd-section-title" onClick={toggleInfo}>
          {infoExpanded ? <FaChevronDown size={10} color={colors.primary} /> : <FaChevronRight size={10} color={colors.disabled} />}
          Agent Info
        </div>
        {infoExpanded && (
          <PanelSection>
          <PanelSectionRow>
            <Field
              label="Name"
              icon={<FaComputer color={colors.capy} />}
              onClick={handleEditName}
            >
              <Focusable style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="cd-value">{agentName}</span>
                <FaPen size={12} style={{ opacity: 0.5 }} />
              </Focusable>
            </Field>
          </PanelSectionRow>

          <PanelSectionRow>
            <Field label="Platform">
              <span className="cd-value">{getPlatformDisplay(platform)}</span>
            </Field>
          </PanelSectionRow>

          <PanelSectionRow>
            <Field label="Version" icon={<FaCircleInfo color={colors.capy} />}>
              <span className="cd-mono">{version}</span>
            </Field>
          </PanelSectionRow>

          <CheckForUpdatesRow currentVersion={version} />

          <PanelSectionRow>
            <Field
              label="Install path"
              icon={<FaFolder color={colors.capy} />}
              onClick={handleSelectFolder}
            >
              <Focusable style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="cd-mono" style={{ fontSize: "0.85em" }}>{installPath}</span>
                <FaFolderOpen size={14} style={{ opacity: 0.5 }} />
              </Focusable>
            </Field>
          </PanelSectionRow>
          </PanelSection>
        )}
      </div>

      {enabled && (
        <div className="cd-section">
          <div className="cd-section-title" onClick={toggleTelemetry}>
            {telemetryExpanded ? <FaChevronDown size={10} color={colors.primary} /> : <FaChevronRight size={10} color={colors.disabled} />}
            Telemetry
          </div>
          {telemetryExpanded && (
            <PanelSection>
              <PanelSectionRow>
                <ToggleField
                  label="Send hardware metrics"
                  description="Stream CPU, GPU, RAM, battery to Hub"
                  checked={telemetryEnabled}
                  onChange={onTelemetryEnabledChange}
                />
              </PanelSectionRow>

              {telemetryEnabled && (
                <>
                  <PanelSectionRow>
                    <Field
                      label="Interval"
                      icon={<FaChartLine color={colors.capy} />}
                      description="Tap to cycle"
                      onClick={handleCycleInterval}
                    >
                      <span className="cd-mono">{telemetryInterval}s</span>
                    </Field>
                  </PanelSectionRow>

                  <PanelSectionRow>
                    <Field label="Status">
                      <span className={connected ? "cd-status-connected" : "cd-text-disabled"}>
                        {connected && telemetryEnabled ? (
                          <>
                            <span className="cd-pulse" />
                            {" Sending"}
                          </>
                        ) : "Off"}
                      </span>
                    </Field>
                  </PanelSectionRow>
                </>
              )}
            </PanelSection>
          )}
        </div>
      )}

      {enabled && (
        <div className="cd-section">
          <div className="cd-section-title" onClick={toggleConsoleLog}>
            {consoleLogExpanded ? <FaChevronDown size={10} color={colors.primary} /> : <FaChevronRight size={10} color={colors.disabled} />}
            Console Log
          </div>
          {consoleLogExpanded && (
            <PanelSection>
              <PanelSectionRow>
                <ToggleField
                  label="Stream console logs"
                  description="Forward Steam console output to Hub"
                  checked={consoleLogEnabled}
                  onChange={onConsoleLogEnabledChange}
                />
              </PanelSectionRow>

              {consoleLogEnabled && (
                <PanelSectionRow>
                  <Field label="Status" icon={<FaTerminal color={colors.capy} />}>
                    <span className={connected ? "cd-status-connected" : "cd-text-disabled"}>
                      {connected && consoleLogEnabled ? (
                        <>
                          <span className="cd-pulse" />
                          {" Streaming"}
                        </>
                      ) : "Off"}
                    </span>
                  </Field>
                </PanelSectionRow>
              )}
            </PanelSection>
          )}
        </div>
      )}

    </>
  );
};

export default StatusPanel;
