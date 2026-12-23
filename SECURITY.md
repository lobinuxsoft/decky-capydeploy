# Security Policy

> This plugin is part of [CapyDeploy](https://github.com/lobinuxsoft/capydeploy). For security concerns affecting the overall project, please refer to the [main project's security policy](https://github.com/lobinuxsoft/capydeploy/blob/master/SECURITY.md).

## Supported Versions

| Version | Supported |
|---------|-----------|
| Latest | Yes |
| Older | No |

As an early-stage project, only the latest version receives updates.

## Reporting a Concern

If you discover a potential security issue, please report it privately:

1. **Do NOT** open a public issue, pull request or discussion
2. **Do** use GitHub's private vulnerability reporting: [Report a vulnerability](https://github.com/lobinuxsoft/decky-capydeploy/security/advisories/new) (Security tab → "Report a vulnerability")
3. Include as much detail as possible to help reproduce and understand the issue: plugin version, device and OS, and the messages or files involved

## Response Timeline

- **Acknowledgment**: Within 72 hours
- **Initial assessment**: Within 1 week
- **Resolution timeline**: Depends on complexity, communicated after assessment

## Scope

This policy applies to:
- The Decky plugin Python backend (WebSocket server, pairing, uploads)
- The React/TypeScript frontend running inside Decky Loader
- Pairing token storage and management
- File upload handling and Steam shortcut creation

**Out of scope**:
- Decky Loader itself — report to [SteamDeckHomebrew/decky-loader](https://github.com/SteamDeckHomebrew/decky-loader)
- CapyDeploy Hub — report to [lobinuxsoft/capydeploy](https://github.com/lobinuxsoft/capydeploy)
- Third-party dependencies — report to their respective projects

## Security Considerations

This plugin handles:
- **Pairing tokens**: Stored locally in `~/homebrew/settings/capydeploy.json`
- **WebSocket connections**: From CapyDeploy Hub on the local network
- **File uploads**: Game files received and written to disk
- **File browser**: List, upload, download, rename and delete under the user's home and `/run/media`
- **Steam shortcuts**: Modification of Steam configuration via SteamClient APIs and `shortcuts.vdf`

### How input is handled

Everything received from the Hub is treated as untrusted:

- Every WebSocket message is checked for shape (an object with a string `type` and `id`) and every field for type and range before use. A malformed message gets a `400` error; an unexpected failure while handling it gets a `500` error. Neither stops the server or drops the connection. Messages that can't be parsed at all, or have no usable `id`, are logged and dropped.
- Binary messages (upload chunks, artwork) are only accepted after the Hub is paired.
- Relative paths (game names, upload file paths, file-browser upload names) can't be absolute, can't contain `..` or NUL bytes, and can't point at the target folder itself. File-browser paths must stay under the allowed roots.
- Data channel tokens are compared in constant time.
- Steam and game data read from disk is handled defensively: `shortcuts.vdf` entries with an unexpected shape are skipped and the file is never rewritten unless the shortcut was found, and game logs that aren't valid UTF-8 are read with replacement characters.

### Dependency audit

CI runs `pip-audit` against the exact packages vendored in `py_modules/` (what ships in the plugin) and `bun audit` against `bun.lock`. A new advisory fails CI until it is fixed or listed here with a reason.

Findings that currently stay, all in build-time tooling that never ships in the plugin:

| Advisory | Package | Why it stays |
|----------|---------|--------------|
| [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | `glob` 10.x / 7.x | Pulled in by `@rollup/plugin-commonjs` 26 and `@decky/rollup`, whose ranges don't allow the fixed major. Only used by the local build with our own fixed patterns; no AbortSignal is passed. |
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | `minimatch` 9.x / 3.x | Same dependents. Patterns come from our own build config, never from user input. |
| [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | `minimatch` 9.x / 3.x | Same dependents. `minimatch.escape()` isn't used by the build. |

Last audit: 2026-12-23.

### Secrets

GitHub secret scanning and push protection are enabled for this repository, so pushes that contain known credential formats are blocked. The release workflow uses `STORE_SUBMIT_TOKEN` from repository secrets; no credential is stored in tracked files.

### Current limitations

- The Hub connection is plain WebSocket (`ws://`) on the local network, without TLS. Pairing tokens and messages travel unencrypted, so anyone on the same network can read them.
- The TCP data channels used for uploads and the file browser are unencrypted too. Each one is protected by a single-use random token; the MD5 checksum only detects corruption, not tampering.
- Pairing tokens are stored in plain text in the Decky settings file.
- A paired Hub has full access to the user's home and `/run/media` through the file browser, by design.
- Artwork URLs are limited to http/https and literal private, loopback and link-local IPs are blocked, but a host name that resolves to a private address is not.
- The device is announced on the local network over mDNS while the plugin is enabled.

### Best Practices for Users

1. Only pair with devices you trust, on a network you trust
2. Keep Decky Loader and the plugin updated
3. Review connected hubs periodically in the plugin panel and revoke the ones you no longer use

## Recognition

Contributors who responsibly report valid issues will be credited in release notes (unless they prefer anonymity).
