# Public Repository Scan Methodology

This document describes how to reproduce the aggregated scan numbers in [public-scan-summary.json](public-scan-summary.json). No affected repository names, URLs, or file paths are published.

## How to reproduce

Requires Node 20+, `git`, and an authenticated GitHub CLI (`gh`).

```bash
node scripts/scan-public-repos.mjs \
  --limit 60 \
  --max-repos 28 \
  --min-stars 500 \
  --max-size-kb 50000 \
  --pushed-after 2025-06-01 \
  --today 2026-12-29 \
  --exclude-file /path/to/excluded-repos.txt \
  --out docs/public-scan-summary.json \
  --audit-out /tmp/deadcall-audit.jsonl
```

- `--out` writes only aggregated counts and methodology metadata (never repository names).
- `--exclude-file` skips newline-separated `owner/repo` entries kept locally outside the repository; only `excluded_repos_count` is written to the public JSON report.
- `--audit-out` writes local-only JSONL rows outside the repo (`n`, `repo`, `sha`, `path`, `line`, `permalink`, `model`, `record`, `blocked`, `code`, and `context` of ±12 lines with secret redaction) for blind review.

## Detector behavior measured

- **Detector version**: `src/` at commit `6e916054bf51e3fa742d2108d16115369b8b2c87` (merged to `main` via PR #32 at `39e951bf12d23071df29f46f1533c7fec78fe051`).
- Starting with PR #32, `scanPath` skips test/fixture paths, data catalog/pricing files, comments/docstrings, model lists/lookup keys, and model-name comparisons, so the report no longer splits test vs non-test counts.

## Baseline run (2026-12-29, held-out repositories)

Query filters: public, non-fork, non-archived repositories with `>= 500` stars, `<= 50,000 KB`, pushed since `2025-06-01`, matching `openai` or `anthropic` in README, description, or topics (deduplicated across queries), excluding 29 repositories from prior scans (including the repositories used while developing PR #32).

| Metric | Value |
| --- | --- |
| Repositories discovered and scanned (held-out) | 28 (0 failed clones; 29 prior repos excluded) |
| Repositories with any finding | 3 / 28 (10.7%) |
| Repositories with a shutdown within 30 days | 3 / 28 (10.7%) |
| Repositories with `DC-2027-0001` (`gpt-4o`/`gpt-4.1`, shuts down `2027-01-14`) | 3 / 28 (10.7%) |
| Total findings | 17 |
| Auto-fixable vs blocked (file-level parameter check) | 10 auto-fixable, 4 of 17 findings (23.5%) in files that also use a parameter the replacement may reject, 3 without an automatic replacement |

## Blind automated review (all 17 findings, no sampling)

Because the held-out scan produced 17 findings (<= 50), an AI performed a blind **automated review** of all 17 findings using a strict rule: a finding is a **true positive** only if the code calls the model; comments, tests, documentation, messages, model lists/patterns, migrations, and example configs are **false positives**.

- **1 / 17** true positive (`n=1`, borderline). Only **1 of the 28 scanned repositories** contained a real model call, and that finding was borderline.
- **16 / 17** false positives:
  - **4 / 17** migrations / migration comparisons (`n=2–5`)
  - **5 / 17** documentation text or error/log messages (`n=6, 8, 11, 12, 13`)
  - **3 / 17** lists or patterns (`n=7, 9, 10`)
  - **4 / 17** example configuration files (`n=14–17`)
- **Borderline cases**: 7 rows (`n=1, 4, 5, 14–17`); counting all borderline rows as hits would yield **7 / 17**.

| n | Model ID | Category | Verdict |
| --- | --- | --- | --- |
| 1 | `gpt-4o-mini` | model call | true positive (borderline) |
| 2 | `gpt-4o` | migration / comparison | false positive |
| 3 | `gpt-4o` | migration / comparison | false positive |
| 4 | `gpt-4o` | migration / comparison | false positive (borderline) |
| 5 | `gpt-4o` | migration / comparison | false positive (borderline) |
| 6 | `whisper-1` | doc / message | false positive |
| 7 | `gpt-4o` | list / pattern | false positive |
| 8 | `whisper-1` | doc / message | false positive |
| 9 | `claude-sonnet-4-5` | list / pattern | false positive |
| 10 | `claude-opus-4-5` | list / pattern | false positive |
| 11 | `whisper-1` | doc / message | false positive |
| 12 | `gpt-4o` | doc / message | false positive |
| 13 | `gpt-4o` | doc / message | false positive |
| 14 | `gpt-4o` | example config | false positive (borderline) |
| 15 | `gpt-4o-mini` | example config | false positive (borderline) |
| 16 | `claude-sonnet-4-5-20250929` | example config | false positive (borderline) |
| 17 | `claude-sonnet-4-5-20250929` | example config | false positive (borderline) |

## Historical pre-#32 baseline (superseded)

Prior to PR #32, an earlier scan (`2026-12-28`, `--limit 20`, 28 repositories) against `src/scan.js` at commit `eaf78f51f351432fac6277c5a8a3d5514228a27d` (`src/` unchanged since `42e8c402c5b57289232a6101b4c5545d18e916f5`) matched **246 string references** across 10 / 28 repositories (107 non-test, 139 in tests/fixtures; 103 in files with parameter blockers). In a blind **automated review** of 30 stratified findings from a 2026-12-29 re-scan (2 per baseline model ID; not extrapolable to the 246 references), **3 / 30** were true positives and **27 / 30** were false positives (13 lists/catalogs, 10 tests, 4 name comparisons; 13 borderline, or 16 / 30 if counted as hits). Those pre-#32 numbers no longer describe the current detector.

Because GitHub search rankings change over time, re-running the script later will return slightly different counts; the script parameters, detector `src/` commit SHA, and reference date are stored inside `public-scan-summary.json`.
