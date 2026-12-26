/**
 * ReportProblemModal - Shows the prefilled GitHub issue as a QR code, so the
 * user can finish the report on a phone instead of typing with a controller.
 * It can also be opened in Steam's own browser.
 */

import { DialogButton, Focusable, ModalRoot, Navigation } from "@decky/ui";
import { call } from "@decky/api";
import { VFC, useEffect, useMemo, useState } from "react";
import { getModalCSS } from "../styles/theme";
import { buildReport, qrPath, type ReportInfo } from "../report";

interface ReportProblemModalProps {
  closeModal?: () => void;
}

const ReportProblemModal: VFC<ReportProblemModalProps> = ({ closeModal }) => {
  // undefined while loading; null when the backend didn't answer.
  const [info, setInfo] = useState<ReportInfo | null | undefined>(undefined);

  useEffect(() => {
    let mounted = true;
    call<[], ReportInfo>("get_report_info")
      .then((result) => mounted && setInfo(result))
      .catch((e) => {
        console.error("[CapyDeploy] report info failed:", e);
        if (mounted) setInfo(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const report = useMemo(() => (info === undefined ? null : buildReport(info)), [info]);
  const qr = useMemo(() => report && qrPath(report.url), [report]);

  const openHere = () => {
    if (!report) return;
    closeModal?.();
    Navigation.CloseSideMenus();
    Navigation.NavigateToExternalWeb(report.url);
  };

  return (
    <ModalRoot closeModal={closeModal}>
      <style>{getModalCSS()}</style>
      <div className="cd-modal-progress">
        <div className="cd-modal-title">Report a problem</div>
        <div className="cd-report-body">
          <div className="cd-report-qr">
            {qr && (
              <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" role="img" aria-label="QR code">
                <rect width={qr.size} height={qr.size} fill="#fff" />
                <path d={qr.path} fill="#000" />
              </svg>
            )}
          </div>
          <div className="cd-report-text">
            <div>
              Scan the code to finish the report on your phone. It opens a GitHub issue with these details filled in:
            </div>
            {report && (
              <pre className="cd-report-env">{report.environment || "This device's details couldn't be read."}</pre>
            )}
            <div>
              Nothing is sent until you submit it, and you need a GitHub account. Issues are public: leave out pairing
              codes, IP addresses and anything private.
            </div>
          </div>
        </div>
        <Focusable className="cd-modal-actions" flow-children="horizontal">
          <DialogButton onClick={closeModal}>Close</DialogButton>
          <DialogButton onClick={openHere} disabled={!report}>
            Open on this device
          </DialogButton>
        </Focusable>
      </div>
    </ModalRoot>
  );
};

export default ReportProblemModal;
