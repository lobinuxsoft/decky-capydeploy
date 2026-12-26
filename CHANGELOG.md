# Changelog

All notable changes to the CapyDeploy Decky Plugin will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and this project adheres to [Semantic Versioning](https://semver.org/).

For the full CapyDeploy project changelog, see the [main project](https://github.com/lobinuxsoft/capydeploy/blob/master/CHANGELOG.md).

## [1.5.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.4.3...v1.5.0) (2026-12-26)


### Features

* report a problem from the plugin with a QR code ([69b9f50](https://github.com/lobinuxsoft/decky-capydeploy/commit/69b9f5006386a6881c686ed8a1fd95de6c8f4bc6))
* report a problem from the plugin with a QR code ([c8ba333](https://github.com/lobinuxsoft/decky-capydeploy/commit/c8ba3333cfff53728e84ca7a0b49b2a3b4a931d3))

## [1.4.3](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.4.2...v1.4.3) (2026-12-24)


### Bug Fixes

* stop logging artwork payloads, keep events in memory, fix build.bat ([b1df150](https://github.com/lobinuxsoft/decky-capydeploy/commit/b1df1500fdf13d1553443b05791df42d6dc579f8))
* stop logging artwork payloads, keep events in memory, fix build.bat ([b21ade8](https://github.com/lobinuxsoft/decky-capydeploy/commit/b21ade8b7ffaef9b23c57952c8854d9e02237a97))

## [1.4.2](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.4.1...v1.4.2) (2026-12-23)


### Bug Fixes

* **deps:** update vendored zeroconf and patch build tooling ([0bf322d](https://github.com/lobinuxsoft/decky-capydeploy/commit/0bf322d7a86e5a5cdd40b62ed1a36911f9e4f800)), refs [#38](https://github.com/lobinuxsoft/decky-capydeploy/issues/38)
* validate Hub input and add dependency audit to CI ([cfb49fb](https://github.com/lobinuxsoft/decky-capydeploy/commit/cfb49fbd6e01c85642da7ad5cfd7bf62087a0bd4))
* validate Hub messages and Steam data before use ([ffe8acf](https://github.com/lobinuxsoft/decky-capydeploy/commit/ffe8acf3313849eac2f57a3bcdf60e533bcb796e)), refs [#38](https://github.com/lobinuxsoft/decky-capydeploy/issues/38)

## [1.4.1](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.4.0...v1.4.1) (2026-12-18)


### Bug Fixes

* apply artwork-update icons through shortcuts.vdf, not CEF slot 4 ([224776d](https://github.com/lobinuxsoft/decky-capydeploy/commit/224776dc9c7b0f83ae5446e16acf9672bb823f28))
* apply artwork-update icons through shortcuts.vdf, not CEF slot 4 ([4ca0661](https://github.com/lobinuxsoft/decky-capydeploy/commit/4ca0661cbf77c9a941904e1752467642a7169e82))

## [1.4.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.3.0...v1.4.0) (2026-12-18)


### Features

* add "Check for updates" button to the plugin panel ([6b9c613](https://github.com/lobinuxsoft/decky-capydeploy/commit/6b9c613edb88554376807081f679004418721411))
* add "Check for updates" button to the plugin panel ([94d7a6f](https://github.com/lobinuxsoft/decky-capydeploy/commit/94d7a6f1d484178c71af0c0f5396469d4aec7bbc))
* keep the Check for updates button always visible ([e38e945](https://github.com/lobinuxsoft/decky-capydeploy/commit/e38e9454b967eedf430dba008c7b7ba1f06b090d))

## [1.3.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.2.2...v1.3.0) (2026-12-16)


### Features

* notify about new plugin releases and update from the panel ([9704c72](https://github.com/lobinuxsoft/decky-capydeploy/commit/9704c72656bd53349942d06f5b1cf1f6efe995fa))
* notify about new plugin releases and update from the panel ([a5b05ba](https://github.com/lobinuxsoft/decky-capydeploy/commit/a5b05badfa0c2f0136a5b407c7a779fb1c457037))

## [1.2.2](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.2.1...v1.2.2) (2026-09-13)


### Bug Fixes

* resolve real home path before building shortcut paths ([9266c7e](https://github.com/lobinuxsoft/decky-capydeploy/commit/9266c7ed2997f0bccd9c16ff42d5e2ceb7ff0788))
* resolve real home path before building shortcut paths ([23295d3](https://github.com/lobinuxsoft/decky-capydeploy/commit/23295d3473077434485a5265a86c66ac5de05605)), closes [#35](https://github.com/lobinuxsoft/decky-capydeploy/issues/35)

## [1.2.1](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.2.0...v1.2.1) (2026-05-01)


### Bug Fixes

* **decky:** render plugin on SteamOS 3.7.x ([bced7b4](https://github.com/lobinuxsoft/decky-capydeploy/commit/bced7b43c8fe5002840465a687712e8fd8b5a472))
* **decky:** render plugin on SteamOS 3.7.x ([f8cb71e](https://github.com/lobinuxsoft/decky-capydeploy/commit/f8cb71eb9f1454e6f82f0cf7095cd3e1de578b1d)), closes [#32](https://github.com/lobinuxsoft/decky-capydeploy/issues/32)

## [1.2.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.1.0...v1.2.0) (2026-04-27)


### Features

* **mdns:** event-driven lifecycle callbacks ([ebdcdc0](https://github.com/lobinuxsoft/decky-capydeploy/commit/ebdcdc05778456b0be2103557124a34e01d83e82))
* **ui:** toast notifications for mdns transitions ([8746438](https://github.com/lobinuxsoft/decky-capydeploy/commit/87464389c250e594720ba1decaf806ff3b01ad49))


### Bug Fixes

* mDNS network race + event-driven UI feedback ([6ffe1f3](https://github.com/lobinuxsoft/decky-capydeploy/commit/6ffe1f3617a9dfec4e450cf2daa06a480b7306ef))
* **mdns:** re-register after network recovery (suspend/wake) ([28fcbea](https://github.com/lobinuxsoft/decky-capydeploy/commit/28fcbea72b9fbafb3d9206091488fddefd46704e))
* **mdns:** wait for network at boot and re-register on IP change ([5c098e6](https://github.com/lobinuxsoft/decky-capydeploy/commit/5c098e6eb0708d5dfd2fdaad5dd172cabed3950f)), closes [#28](https://github.com/lobinuxsoft/decky-capydeploy/issues/28) [#29](https://github.com/lobinuxsoft/decky-capydeploy/issues/29)

## [1.1.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.0.2...v1.1.0) (2026-04-20)


### Features

* persist progress visibility after modal dismissal ([d528dbf](https://github.com/lobinuxsoft/decky-capydeploy/commit/d528dbfb933bee6453346a14d609557d11074365))
* persist progress visibility after modal dismissal ([3b0156f](https://github.com/lobinuxsoft/decky-capydeploy/commit/3b0156f1c05e4b47fc3c96037f0eb841908aeb23))


### Bug Fixes

* detect bun as package manager in build.sh ([ea54540](https://github.com/lobinuxsoft/decky-capydeploy/commit/ea545404e359075dda692bf3219344324cdbe11e))
* reorder build.sh steps to avoid dist being wiped by frontend build ([f0739cf](https://github.com/lobinuxsoft/decky-capydeploy/commit/f0739cfdf990b7bf4a4e184b87641ccf5637e707))
* unbreak build.sh in standalone mode ([15c8eab](https://github.com/lobinuxsoft/decky-capydeploy/commit/15c8eab46628707b4de53420f1565e9706b005a4))
* use build/ dir for standalone plugin output to avoid self-copy loop ([8c8863c](https://github.com/lobinuxsoft/decky-capydeploy/commit/8c8863c16f39ccefc4cd28de0e9c5750372600f7))

## [1.0.2](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.0.1...v1.0.2) (2026-03-27)


### Bug Fixes

* timing-safe token comparison in pairing ([8089fe8](https://github.com/lobinuxsoft/decky-capydeploy/commit/8089fe803ecf9f0c28ed89e6dcea3c634f3ed1e6))
* use timing-safe comparison for token validation ([3b1896d](https://github.com/lobinuxsoft/decky-capydeploy/commit/3b1896d024a747f8928ee40e9fbcf3a142b18d95)), closes [#19](https://github.com/lobinuxsoft/decky-capydeploy/issues/19)

## [1.0.1](https://github.com/lobinuxsoft/decky-capydeploy/compare/v1.0.0...v1.0.1) (2026-03-15)


### Refactoring

* **handlers:** split filesystem into focused submodules ([5f03e11](https://github.com/lobinuxsoft/decky-capydeploy/commit/5f03e11b9aa54adf4e73e9bc651ca984e504c13c))
* **handlers:** split filesystem.py into browse/transfer/sandbox modules ([9c4e448](https://github.com/lobinuxsoft/decky-capydeploy/commit/9c4e44840f6cc62c693f02d245b64a85789f3c0d))

## [1.0.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.10.0...v1.0.0) (2026-03-15)


### ⚠ BREAKING CHANGES

* all file transfers now use TCP data channels with MD5 checksums instead of WebSocket. Protocol messages changed: FsUploadRequest no longer contains inline data, new FsUploadReady/FsDownloadReady responses include TCP port and token for data channel negotiation.

### Features

* **agent:** add remote file browser with TCP transfers ([0a8d4fa](https://github.com/lobinuxsoft/decky-capydeploy/commit/0a8d4fa19608c3ba56d0182b7bed296ea4fe30ac)), closes [#49](https://github.com/lobinuxsoft/decky-capydeploy/issues/49)
* remote file browser with TCP file transfers ([391320a](https://github.com/lobinuxsoft/decky-capydeploy/commit/391320a89c729a9bf5e501e6f534d1e0312ffd24))

## [0.10.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.9.0...v0.10.0) (2026-02-23)


### Features

* add MD5 checksum verification, transfer ACK, and bidirectional cancel ([ede97e5](https://github.com/lobinuxsoft/decky-capydeploy/commit/ede97e52a35dd2c35eb41650f1be97d9ceace897))
* MD5 checksum verification, transfer ACK, and bidirectional cancel ([85286b2](https://github.com/lobinuxsoft/decky-capydeploy/commit/85286b249bc9929e963a460efcad06bde7c2180e))

## [0.9.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.8.0...v0.9.0) (2026-02-20)


### Features

* add TCP data channel for direct file transfers ([b4314a7](https://github.com/lobinuxsoft/decky-capydeploy/commit/b4314a7b376c87a44b7a3b4005ecc74f76090d1e))
* add TCP data channel for direct file transfers ([d91168e](https://github.com/lobinuxsoft/decky-capydeploy/commit/d91168e34841ae4989446adeed9fe9ae8cf8a997))

## [0.8.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.7.2...v0.8.0) (2026-02-19)


### Features

* add protocol version negotiation to hub handshake ([b83e20c](https://github.com/lobinuxsoft/decky-capydeploy/commit/b83e20caaa43338fca660aa63f9dcd5c2975b303))

## [0.7.2](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.7.1...v0.7.2) (2026-02-19)


### Bug Fixes

* **ci:** include handlers directory in release package ([fabc7c4](https://github.com/lobinuxsoft/decky-capydeploy/commit/fabc7c4a1dbc250700dfa90d54b9058830cc0dda))

## [0.7.1](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.7.0...v0.7.1) (2026-02-19)


### Refactoring

* **decky:** split ws_server.py into focused handler modules ([d15ec1c](https://github.com/lobinuxsoft/decky-capydeploy/commit/d15ec1c118251ca08a87854862e7b0a7a0055fa3))
* **decky:** split ws_server.py into focused handler modules ([8ca5d98](https://github.com/lobinuxsoft/decky-capydeploy/commit/8ca5d98d1f75d69e94bf43c1a17cffc34fe0fa2f))

## [0.7.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.6.2...v0.7.0) (2026-02-17)


### Features

* **ui:** add full lockout UX for pairing rate limiting ([a1f3c2a](https://github.com/lobinuxsoft/decky-capydeploy/commit/a1f3c2af2dd9d712f34440fb888569563e6fe358)), closes [#154](https://github.com/lobinuxsoft/decky-capydeploy/issues/154)
* **ui:** auto-close pairing code modal on successful pairing ([49aedf0](https://github.com/lobinuxsoft/decky-capydeploy/commit/49aedf088dca92717231d70c052f8cb6723fcb2b))


### Bug Fixes

* **security:** add rate limiting to pairing brute-force attempts ([dec0cc1](https://github.com/lobinuxsoft/decky-capydeploy/commit/dec0cc1a06634083407d580a160a0e2a44b008ae)), closes [#154](https://github.com/lobinuxsoft/decky-capydeploy/issues/154)
* **security:** enforce SSL certificate verification in artwork downloads ([be27686](https://github.com/lobinuxsoft/decky-capydeploy/commit/be27686468490439955e2430c3bc5de2ad6ad8e0)), closes [#152](https://github.com/lobinuxsoft/decky-capydeploy/issues/152)
* **security:** use cryptographic PRNG for pairing codes and auth tokens ([4138f29](https://github.com/lobinuxsoft/decky-capydeploy/commit/4138f29c8d09f00d3a95450033c03442c08248f0)), closes [#153](https://github.com/lobinuxsoft/decky-capydeploy/issues/153)
* **security:** validar paths en uploads para prevenir path traversal ([385cfb0](https://github.com/lobinuxsoft/decky-capydeploy/commit/385cfb0acb8d217065a6f52ed2835620004b5268)), closes [#150](https://github.com/lobinuxsoft/decky-capydeploy/issues/150)
* **security:** validate artwork URLs to prevent SSRF attacks ([b1e788e](https://github.com/lobinuxsoft/decky-capydeploy/commit/b1e788e46d0db898c2e3a9a3a41d46bdab2ab768))

## [0.6.2](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.6.1...v0.6.2) (2026-02-15)


### Bug Fixes

* remove root flag and fix_permissions workaround ([a48e18c](https://github.com/lobinuxsoft/decky-capydeploy/commit/a48e18c667e68cecda4fd559ccd48f77dbff93b4))

## [0.6.1](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.6.0...v0.6.1) (2026-02-13)


### Bug Fixes

* **ci:** incluir archivos de telemetría y console log en build y release ([fbd1ce6](https://github.com/lobinuxsoft/decky-capydeploy/commit/fbd1ce652712e89fc967214158b76659421c683e))

## [0.6.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.5.0...v0.6.0) (2026-02-12)


### Features

* telemetría, console log y game log wrapper ([#3](https://github.com/lobinuxsoft/decky-capydeploy/issues/3)) ([0398b59](https://github.com/lobinuxsoft/decky-capydeploy/commit/0398b590f4986d6b0f3d574056c4e0d17d9287d3))


### Bug Fixes

* correct plugin download link to standalone repo release ([9c7775f](https://github.com/lobinuxsoft/decky-capydeploy/commit/9c7775f85bd0c31107eacb24e09577d04ea43398))
* handle first-time submodule add in store-submit workflow ([f8813d8](https://github.com/lobinuxsoft/decky-capydeploy/commit/f8813d8db22189fbe5789b52a2b283bd262a121a))
* use fixed asset name for stable latest download URL ([7ad0789](https://github.com/lobinuxsoft/decky-capydeploy/commit/7ad07893df05aff8545951b06b02168bb8cd0695))

## [0.5.0](https://github.com/lobinuxsoft/decky-capydeploy/compare/v0.4.0...v0.5.0) (2026-02-09)


### Features

* add CI workflow and auto-submit to Decky Plugin Store ([56b1431](https://github.com/lobinuxsoft/decky-capydeploy/commit/56b14317dff74d55f61fad7c0e53e7fb6a8c38b3))
* add release-please for independent versioning ([349754f](https://github.com/lobinuxsoft/decky-capydeploy/commit/349754f06955992531c8c7adadf11c42f5c84635))
* **build:** unificar versionado con archivo VERSION como fuente única ([324d050](https://github.com/lobinuxsoft/decky-capydeploy/commit/324d050bc5a287c91e460d2ae9aa0ace01228834))
* **decky:** agregar soporte de artwork local al agente Decky ([ee9f394](https://github.com/lobinuxsoft/decky-capydeploy/commit/ee9f3949326e82370f8b12f00f4974a0aae5244f))
* **decky:** habilitar paneles colapsables con PanelSection title ([7daf0ca](https://github.com/lobinuxsoft/decky-capydeploy/commit/7daf0caceabe790a652a8ce19cb4f17f0dceb66d))
* **decky:** implementar paneles colapsables preservando estilo glass ([c81b186](https://github.com/lobinuxsoft/decky-capydeploy/commit/c81b186d64a99f27967c25e2b0418f300e7e6e9d))
* **decky:** persistir estado de paneles colapsables con usePanelState ([ec30c27](https://github.com/lobinuxsoft/decky-capydeploy/commit/ec30c27afe74a7af5b7eb9bbd8f9f6239442246e))
* prepare for Decky Plugin Store submission ([a7eda4c](https://github.com/lobinuxsoft/decky-capydeploy/commit/a7eda4c48e3cbc68e36cc3c4b4d2039941e66d4b))
* prepare for standalone repo and Decky Plugin Store ([3edd38e](https://github.com/lobinuxsoft/decky-capydeploy/commit/3edd38e49a3f9a82a172b15875f4afa40994928d))


### Bug Fixes

* **agent-decky:** aplicar Proton a .exe, reducir toasts y subir límite WS ([14ca829](https://github.com/lobinuxsoft/decky-capydeploy/commit/14ca8293bdf25e0e79291af3faacef55f27d24de))
* **core:** eliminar código muerto y corregir memory leaks ([3fcd356](https://github.com/lobinuxsoft/decky-capydeploy/commit/3fcd356a0d1903f9c22f55a201a5e34e7f73e8a7)), closes [#67](https://github.com/lobinuxsoft/decky-capydeploy/issues/67)
* **decky:** aplicar artwork via SteamClient API para visibilidad inmediata ([8e34be2](https://github.com/lobinuxsoft/decky-capydeploy/commit/8e34be28ed055fde92c198626f38c8a4b635ab98))
* **decky:** corregir flujo de artwork local para agente Decky ([170112e](https://github.com/lobinuxsoft/decky-capydeploy/commit/170112e9a2efb861e409958624c9072c3a39369e))
* **decky:** corregir memory leaks en plugin Decky ([64b3696](https://github.com/lobinuxsoft/decky-capydeploy/commit/64b3696b07ad37deed30ed931e589dc9e22f16c4))
* **decky:** leer versión desde package.json en vez de hardcodear ([e409ad4](https://github.com/lobinuxsoft/decky-capydeploy/commit/e409ad4559f05ac2de7f537646ff4f9b31208819)), closes [#81](https://github.com/lobinuxsoft/decky-capydeploy/issues/81)
* **decky:** mostrar juegos instalados sin conexión activa ([31fdd49](https://github.com/lobinuxsoft/decky-capydeploy/commit/31fdd49ae91ccf4f31e958903f9d64f85113074b)), closes [#82](https://github.com/lobinuxsoft/decky-capydeploy/issues/82)


### Refactoring

* centralizar outputs de build en dist/ ([a7764a8](https://github.com/lobinuxsoft/decky-capydeploy/commit/a7764a8d6a4960d0c96f63ff43f508b8b7332a9a))
* **core:** eliminar duplicados menores e implementar cleanup de uploads ([c270d8b](https://github.com/lobinuxsoft/decky-capydeploy/commit/c270d8b8b22ee05aac7abd0f320ec795dc88b6a6)), closes [#67](https://github.com/lobinuxsoft/decky-capydeploy/issues/67)
* eliminar campo capabilities redundante del protocolo ([70ad686](https://github.com/lobinuxsoft/decky-capydeploy/commit/70ad686c5f7285b30587e256b00c8c0e72fd702a))
* reorganizar estructura de agentes ([f082aca](https://github.com/lobinuxsoft/decky-capydeploy/commit/f082acaf108b77142e731ae3b60fe740d5ae62b8))


### Documentation

* add community files and GitHub templates ([08961b4](https://github.com/lobinuxsoft/decky-capydeploy/commit/08961b49c3186f218b6febc7c4cafc08c3b95c67))

## [0.4.0] - 2025-01-XX

### Added
- Initial standalone release (extracted from [capydeploy](https://github.com/lobinuxsoft/capydeploy) monorepo)
- WebSocket server for Hub connections
- Secure pairing with 6-digit codes and token persistence
- Game file upload with chunked transfer and progress tracking
- Steam shortcut creation via `SteamClient.Apps.AddShortcut()`
- Artwork application via `SteamClient.Apps.SetCustomArtworkForApp()`
- mDNS/DNS-SD advertisement for auto-discovery
- Toast notifications for game installs
- Collapsible panel state persistence across QAM open/close
- Hub authorization management (view and revoke)
- Installed games list with delete support
