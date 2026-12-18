/**
 * CheckForUpdatesRow - always-visible "Check for updates" button with an inline result.
 * A newer version also shows the update panel at the top.
 */

import { ButtonItem, PanelSectionRow } from "@decky/ui";
import { VFC } from "react";
import { colors } from "../styles/theme";
import { manualCheckForUpdate, type ManualCheckState } from "../updater";
import { useUpdateState } from "../hooks/useUpdateState";

interface CheckForUpdatesRowProps {
  currentVersion: string | null;
}

function describe(manual: ManualCheckState, current: string | null): { text: string; color: string } | null {
  switch (manual.kind) {
    case "up-to-date":
      return { text: `You have the latest version${current ? ` (${current})` : ""}.`, color: colors.success };
    case "available":
      return { text: `Version ${manual.update.latestVersion} is available. Use the Update button at the top.`, color: colors.primary };
    case "not-ready":
      return { text: `Version ${manual.latestVersion} is published, but its download isn't ready yet. Try again in a few minutes.`, color: colors.disabled };
    case "error":
      return { text: `Couldn't check for updates: ${manual.message}`, color: colors.destructive };
    default:
      return null;
  }
}

const CheckForUpdatesRow: VFC<CheckForUpdatesRowProps> = ({ currentVersion }) => {
  const { manual } = useUpdateState();
  const checking = manual.kind === "checking";
  const result = describe(manual, currentVersion);

  return (
    <>
      <PanelSectionRow>
        <ButtonItem
          layout="below"
          disabled={checking || !currentVersion}
          onClick={() => currentVersion && manualCheckForUpdate(currentVersion)}
        >
          {checking ? "Checking…" : "Check for updates"}
        </ButtonItem>
      </PanelSectionRow>
      {result && (
        <PanelSectionRow>
          <div style={{ color: result.color, fontSize: "12px" }} role="status">
            {result.text}
          </div>
        </PanelSectionRow>
      )}
    </>
  );
};

export default CheckForUpdatesRow;
