# Public Repository Scan Methodology

This document describes how to reproduce the aggregated scan numbers in [public-scan-summary.json](public-scan-summary.json). No affected repository names, URLs, or file paths are published.

## How to reproduce

Requires Node 20+, `git`, and an authenticated GitHub CLI (`gh`).

```bash
node scripts/scan-public-repos.mjs \
  --limit 100 \
  --max-repos 28 \
  --min-stars 500 \
  --max-size-kb 50000 \
  --pushed-after 2025-06-01 \
  --today 2026-12-29 \
  --exclude-file /path/to/excluded-repos.txt \
  --out docs/public-scan-summary.json \
  --audit-out /tmp/deadcall-audit.jsonl
```

- `--out` writes only aggregated counts (`high` calls and `low` warnings separately) and methodology metadata — never repository names.
- `--exclude-file` skips newline-separated `owner/repo` entries kept locally outside the repository; only `excluded_repos_count` is written to the public JSON report.
- `--audit-out` writes local-only JSONL rows outside the repo (`n`, `repo`, `sha`, `path`, `line`, `permalink`, `model`, `record`, `confidence`, `blocked`, `code`, and `context` of ±12 lines with secret redaction) for blind review.

## Detector behavior measured

- **Detector version**: `src/` at commit `4b487deb87427f08406058e06138950220d3ee74` (from PR #34, merged into `main` via PR #48 at `f785b7a`).
- The merge in PR #48 (`f785b7a`) only changed CLI output formatting; detection logic is identical to `4b487de`.
- Findings are split into **calls** (`high` confidence — model IDs that reach an API call or `model` field) and **warnings** (`low` confidence — references in doubtful paths or fallback expressions that do not clearly reach a call).

## Current baseline run (2026-12-29, held-out repositories)

Query filters: public, non-fork, non-archived repositories with `>= 500` stars, `<= 50,000 KB`, pushed since `2025-06-01`, matching `openai` or `anthropic` in README, description, or topics (deduplicated across queries), excluding 60 repositories from earlier scans and detector-tuning sets.

| Metric | Value |
| --- | --- |
| Repositories discovered and scanned (held-out) | 28 (0 failed clones; 60 prior repos excluded) |
| Repositories with calls (`high`) | 8 / 28 (28.6%) |
| Repositories with warnings (`low`) | 1 / 28 (3.6%) |
| Repositories with a shutdown within 30 days | 7 / 28 (25.0%) |
| Repositories with `DC-2027-0001` (`gpt-4o`/`gpt-4.1`, shuts down `2027-01-14`) | 7 / 28 (25.0%) |
| Total findings | 38 (22 calls + 16 warnings) |
| Calls (`high`) breakdown | 9 auto-fixable, 9 blocked by incompatible parameters, 4 without an automatic replacement |
| Warnings (`low`) breakdown | 7 auto-fixable, 4 blocked by incompatible parameters, 5 without an automatic replacement |

## Blind automated review (AI, all 38 findings, seed `20261229`)

All 38 findings were shuffled with fixed seed `20261229` and reviewed blindly by an AI without `confidence`, `record`, or `blocked` labels. A finding is **real** only if the code calls the model; comments, tests, documentation, messages, model lists/catalogs, and comparisons are **false positives**.

- **Calls (`high`)**: **19 / 22** real calls (**86%** precision; 3 false positives).
- **Warnings (`low`)**: **4 / 16** were real calls (12 false positives). That means **4 of the 23** real calls in the sample remain warnings only; all 4 are fallback expressions such as `or "gpt-4o"`.

### Limitations

- **Sample size and concentration**: 28 repositories is a small held-out sample, and a single repository accounts for **23 of the 38** findings.
- **Measurement commit vs `main`**: the scan ran on `4b487de`; merging into `main` via PR #48 (`f785b7a`) changed only CLI output formatting, not detection.
- **Automated review**: verdicts come from a blind AI review rather than a human audit.

| n | Model ID | Type | Verdict |
| --- | --- | --- | --- |
| 1 | `gpt-4o` | call (`high`) | real |
| 2 | `gpt-4o-mini` | call (`high`) | real |
| 3 | `gpt-4.1-mini` | call (`high`) | real |
| 4 | `gpt-4o` | warning (`low`) | real |
| 5 | `gpt-4.1` | call (`high`) | real |
| 6 | `gpt-4o` | warning (`low`) | false positive |
| 7 | `whisper-1` | warning (`low`) | false positive |
| 8 | `gpt-4o-transcribe` | warning (`low`) | false positive |
| 9 | `gpt-4.1` | warning (`low`) | false positive |
| 10 | `gpt-4.1-mini` | call (`high`) | real |
| 11 | `gpt-4o-2024-08-06` | warning (`low`) | false positive |
| 12 | `gpt-4o-mini-transcribe` | warning (`low`) | false positive |
| 13 | `gpt-4o` | warning (`low`) | real |
| 14 | `claude-sonnet-4-5` | warning (`low`) | false positive |
| 15 | `gpt-4o-mini-2024-07-18` | call (`high`) | false positive |
| 16 | `gpt-4.1` | call (`high`) | real |
| 17 | `whisper-1` | call (`high`) | false positive |
| 18 | `whisper-1` | warning (`low`) | false positive |
| 19 | `gpt-4.1-mini` | call (`high`) | real |
| 20 | `gpt-5` | warning (`low`) | false positive |
| 21 | `gpt-4o-mini` | call (`high`) | real |
| 22 | `gpt-4o-mini` | call (`high`) | real |
| 23 | `gpt-4o` | call (`high`) | real |
| 24 | `gpt-4o-mini-transcribe` | call (`high`) | real |
| 25 | `whisper-1` | call (`high`) | real |
| 26 | `gpt-4o` | warning (`low`) | real |
| 27 | `gpt-4o` | call (`high`) | real |
| 28 | `gpt-4o-mini` | call (`high`) | real |
| 29 | `gpt-4o-mini` | call (`high`) | real |
| 30 | `gpt-4o` | warning (`low`) | real |
| 31 | `gpt-4o` | call (`high`) | real |
| 32 | `gpt-4o` | call (`high`) | real |
| 33 | `gpt-4o-mini-transcribe` | call (`high`) | real |
| 34 | `gpt-4o-mini` | warning (`low`) | false positive |
| 35 | `gpt-4.1-mini` | call (`high`) | false positive |
| 36 | `gpt-4o-mini` | call (`high`) | real |
| 37 | `gpt-4.1-mini` | warning (`low`) | false positive |
| 38 | `whisper-1` | warning (`low`) | false positive |

## Historical measurements (superseded)

- **Post-#32 run (2026-12-29, superseded)**: 28 held-out repositories (29 excluded) against `src/` at `6e916054bf51e3fa742d2108d16115369b8b2c87` (PR #32, merged at `39e951b`) produced 17 findings across 3 / 28 repositories (10 auto-fixable, 4 blocked, 3 without replacement). In a blind AI review of all 17 findings, 1 / 17 was a borderline true positive and 16 / 17 were false positives (7 borderline overall).
- **Pre-#32 run (2026-12-28, superseded)**: 28 repositories (`--limit 20`) against `src/scan.js` at `eaf78f51f351432fac6277c5a8a3d5514228a27d` matched 246 string references across 10 / 28 repositories (107 non-test, 139 in tests/fixtures; 103 in files with parameter blockers). In a blind AI review of 30 stratified findings from a 2026-12-29 re-scan (2 per baseline model ID), 3 / 30 were true positives and 27 / 30 were false positives.

Because GitHub search rankings change over time, re-running the script later will return slightly different counts; the script parameters, detector `src/` commit SHA, and reference date are stored inside `public-scan-summary.json`.
