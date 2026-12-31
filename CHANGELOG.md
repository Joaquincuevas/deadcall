# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

### Fixed
- `o3` is only reported when there is evidence of a model call or setting; unrelated strings such as `label = "o3"` are ignored (#50).

## [0.1.1] - 2026-12-30

### Added
- `check --format json` and `--format sarif` (SARIF 2.1.0 for GitHub Code Scanning), with a `confidence` field per finding.

### Fixed
- SARIF file paths are percent-encoded.

### Changed
- Fewer false positives: model names in comments, docstrings, lists, lookup tables, name comparisons, price catalogs and test files are no longer reported or rewritten.
- Only names with evidence of reaching a call are findings. Others are listed as possible mentions: `fix` skips them and they do not change the exit code.

## [0.1.0] - 2026-12-28

### Added
- Local CLI (`check` and `fix`) with `--fail-within` and `--today` flags.
- Open YAML retirement registry with 5 verified records covering OpenAI (`DC-2026-0001`, `DC-2027-0001`, `DC-2027-0002`) and Anthropic (`DC-2026-0002`, `DC-2027-0003`).
- Parameter blockers for `gpt-6-luna`, `gpt-6.2-sol`, `claude-sonnet-5-6`, and `claude-opus-5-6` so `fix` leaves files untouched when a parameter would return HTTP 400.
- Composite GitHub Action (`action.yml`) with CI smoke test.
- Scanner support for quoted strings in JS/TS/Python/JSON, bare values in `.env`/YAML/TOML/INI (including YAML lists and `.ini` comments), case-insensitive extensions, and full-line comment skipping.
- Strict CLI validation for `--fail-within` and ISO `YYYY-MM-DD` `--today` dates.
