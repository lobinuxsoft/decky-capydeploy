/**
 * UpdatePanel - shows when a newer plugin release is on GitHub and offers
 * an Update button that hands the install to Decky Loader.
 */

import { ButtonItem, PanelSection, PanelSectionRow, Field } from "@decky/ui";
import { VFC, useEffect, useState } from "react";
import { FaDownload } from "react-icons/fa6";
import { colors } from "../styles/theme";
import {
  canSelfUpdate,
  checkForPluginUpdate,
  requestPluginUpdate,
  type PluginUpdate,
} from "../updater";

interface UpdatePanelProps {
  currentVersion: string | null;
}

const UpdatePanel: VFC<UpdatePanelProps> = ({ currentVersion }) => {
  const [update, setUpdate] = useState<PluginUpdate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentVersion) return;
    let alive = true;
    checkForPluginUpdate(currentVersion).then((u) => {
      if (alive) setUpdate(u);
    });
    return () => {
      alive = false;
    };
  }, [currentVersion]);

  if (!update) return null;

  const onUpdate = async () => {
    setBusy(true);
    setError(null);
    try {
      // Decky opens its confirmation dialog; it reloads the plugin on success.
      await requestPluginUpdate(update);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelSection title="Update available">
      <PanelSectionRow>
        <Field
          label={`Version ${update.latestVersion}`}
          description={`You have ${update.currentVersion}`}
          icon={<FaDownload color={colors.primary} />}
          bottomSeparator="none"
        />
      </PanelSectionRow>
      <PanelSectionRow>
        {canSelfUpdate() ? (
          <ButtonItem layout="below" onClick={onUpdate} disabled={busy}>
            {busy ? "Opening installer…" : `Update to ${update.latestVersion}`}
          </ButtonItem>
        ) : (
          <Field
            label="Update from Decky settings"
            description="This Decky Loader version can't install updates for plugins. Download CapyDeploy.zip from GitHub."
            bottomSeparator="none"
          />
        )}
      </PanelSectionRow>
      {error && (
        <PanelSectionRow>
          <div style={{ color: colors.destructive, fontSize: "12px" }}>Update failed: {error}</div>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
};

export default UpdatePanel;
