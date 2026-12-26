/**
 * "Report a problem": builds the prefilled GitHub issue and its QR code.
 *
 * Reports go to the main CapyDeploy repository, where all bugs are tracked
 * (see CONTRIBUTING.md). Nothing is sent from here: the user completes the
 * form in a browser and decides whether to submit it.
 *
 * Issues are public, so the report only holds facts that identify the setup
 * and not the person. Names (device, Hub, games), addresses, paths, tokens
 * and logs must stay out.
 */

import qrcode from "qrcode-generator";

const NEW_ISSUE_URL = "https://github.com/lobinuxsoft/capydeploy/issues/new";

/** Option of the `component` dropdown in the main repo's bug_report.yml. */
const COMPONENT = "decky-plugin (Gaming mode)";

/** Longest value kept from the system. */
const MAX_VALUE_CHARS = 80;

/** Answer of the backend's `get_report_info`. Unknown facts are empty. */
export interface ReportInfo {
  pluginVersion: string;
  deckyVersion: string;
  os: string;
  device: string;
}

export interface Report {
  /** Text for the form's "Environment" field, one `- key: value` per line. */
  environment: string;
  /** Address of the bug form with that text filled in. */
  url: string;
}

/** Keeps a value on one short line of plain characters. */
function clean(value: string): string {
  return value
    .replace(/[^\p{L}\p{N}\s.,:_+\-()]/gu, "")
    .replace(/\s+/g, " ")
    .slice(0, MAX_VALUE_CHARS)
    .trim();
}

/** Without `info` (the backend didn't answer) the form opens empty. */
export function buildReport(info: ReportInfo | null): Report {
  const params = new URLSearchParams({ template: "bug_report.yml", component: COMPONENT });
  const facts: [string, string][] = info
    ? [
        ["CapyDeploy plugin", info.pluginVersion],
        ["Decky Loader", info.deckyVersion],
        ["OS", info.os],
        ["Device", info.device],
      ]
    : [];
  const environment = facts
    .map(([key, value]) => [key, clean(value)])
    .filter(([, value]) => value)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n");
  if (environment) params.set("environment", environment);
  return { environment, url: `${NEW_ISSUE_URL}?${params}` };
}

export interface QrPath {
  /** Side of the square viewBox, in modules, including the quiet zone. */
  size: number;
  /** SVG path that covers the dark modules. */
  path: string;
}

/** Light border the QR standard asks for, in modules. */
const QUIET_ZONE = 4;

/** Encodes `text` as a QR code, ready for an `<svg>`. */
export function qrPath(text: string): QrPath {
  // Type 0 picks the smallest code that fits; level L keeps the modules big.
  const qr = qrcode(0, "L");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  let path = "";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
    }
  }
  return { size: count + QUIET_ZONE * 2, path };
}
