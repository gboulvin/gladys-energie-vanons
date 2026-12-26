# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the Energie VanOns integration, created from the Gladys JavaScript template.
- Electricity price device for the dynamic contract (Netherlands, cloud, via EnergyZero): current, next hour, daily average, lowest and highest price in €/kWh.
- `price_level_changed` scene trigger, `refresh_prices` scene action and `prices` dashboard widget.
- Configuration: VAT, cheap and expensive thresholds, refresh interval; descriptions in English, French, German and Spanish.
- Cover image drawn for the integration.

### Changed

- The SDK is already at its latest version (0.16.1).

### Removed

- Demo devices, weather provider and example scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-energie-vanons/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-energie-vanons/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-energie-vanons/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-energie-vanons/releases/tag/v1.1.0
