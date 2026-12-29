# Public Repository Scan Methodology

This document describes how to reproduce the aggregated scan numbers in [public-scan-summary.json](public-scan-summary.json). No affected repository names, URLs, or file paths are published.

## How to reproduce

Requires Node 20+, `git`, and an authenticated GitHub CLI (`gh`).

```bash
node scripts/scan-public-repos.mjs \
  --limit 20 \
  --min-stars 500 \
  --max-size-kb 50000 \
  --pushed-after 2025-06-01 \
  --today 2026-12-28 \
  --out docs/public-scan-summary.json \
  --audit-out /tmp/deadcall-audit.jsonl
```

- `--out` writes only aggregated counts and methodology metadata (never repository names).
- `--audit-out` writes local-only JSONL rows outside the repo so a sample can be inspected for false positives and deleted afterward.

## Baseline run (2026-12-28)

Query filters: public, non-fork, non-archived repositories with `>= 500` stars, `<= 50,000 KB`, pushed since `2025-06-01`, matching `openai` or `anthropic` in README, description, or topics (deduplicated across queries).

- **Detector version measured**: both the 2026-12-28 baseline scan and the 2026-12-29 re-scan ran against `src/scan.js` at commit `eaf78f51f351432fac6277c5a8a3d5514228a27d` (`src/` unchanged since `42e8c402c5b57289232a6101b4c5545d18e916f5`).
- **Pre-#32 caveat**: these numbers reflect detector behavior **prior to PR #32**, which changes detection. If #32 is merged, these totals will no longer describe the tool and must be re-measured on a different set of repositories.
- All counts below measure **string references** matched by the scanner, not verified API calls.

| Metric | Value |
| --- | --- |
| Repositories discovered and scanned | 28 (0 failed clones) |
| Repositories with any finding | 10 / 28 (35.7%) |
| Repositories with non-test findings | 8 / 28 (28.6%) |
| Repositories with a shutdown within 30 days | 9 / 28 (32.1%) |
| Repositories with `DC-2027-0001` (`gpt-4o`/`gpt-4.1`, shuts down `2027-01-14`) | 8 / 28 (28.6%) total; 6 / 28 (21.4%) non-test |
| Total string references | 246 (107 non-test, 139 in test/fixture paths) |
| Auto-fixable vs blocked (file-level parameter check) | 140 auto-fixable, 103 of 246 references (41.9%; 139 of 246 are in tests or fixtures) in files that also use a parameter the replacement may reject, 3 without an automatic replacement |

## Automated review of a 30-finding sample

Because the original 2026-12-28 local audit file was not saved, a stratified sample was drawn from a **2026-12-29 re-scan** using the same query parameters and `--today 2026-12-28`, taking **2 findings per model ID** across the **15 baseline model IDs** (30 rows; excluding `n=21` and `n=22` from a 16th model ID that appeared only in the re-scan). Because this sample is stratified by model ID rather than randomly drawn from the baseline, its proportions are **not extrapolable** to the 246 baseline references.

An AI performed a blind **automated review** of those 30 rows using a strict rule: a finding is a **true positive** only if the code calls the model; comments, tests, documentation, model lists/catalogs, and name comparisons are **false positives**.

- **3 / 30** true positives (`n=7, 8, 13`).
- **27 / 30** false positives:
  - **13 / 30** lists/catalogs (`n=16, 19, 20, 23–32`)
  - **10 / 30** tests (`n=1, 2, 9, 10, 11, 12, 14, 15, 17, 18`)
  - **4 / 30** name comparisons (`n=3–6`)
- **Borderline cases**: 13 rows (`n=2, 15, 16, 23–32`) were flagged as borderline; counting all borderline rows as hits would yield **16 / 30**.

| n | Model ID | Category | Verdict |
| --- | --- | --- | --- |
| 1 | `gpt-4o` | test | false positive |
| 2 | `gpt-4o` | test | false positive (borderline) |
| 3 | `gpt-5` | name comparison | false positive |
| 4 | `gpt-5` | name comparison | false positive |
| 5 | `o3` | name comparison | false positive |
| 6 | `o3` | name comparison | false positive |
| 7 | `gpt-4.1-mini` | model call | true positive |
| 8 | `gpt-4.1-mini` | model call | true positive |
| 9 | `claude-opus-4-5` | test | false positive |
| 10 | `claude-opus-4-5` | test | false positive |
| 11 | `gpt-4.1` | test | false positive |
| 12 | `gpt-4.1` | test | false positive |
| 13 | `whisper-1` | model call | true positive |
| 14 | `whisper-1` | test | false positive |
| 15 | `claude-sonnet-4-5` | test | false positive (borderline) |
| 16 | `claude-sonnet-4-5` | list/catalog | false positive (borderline) |
| 17 | `gpt-4o-mini` | test | false positive |
| 18 | `gpt-4o-mini` | test | false positive |
| 19 | `claude-sonnet-4-5-20250929` | list/catalog | false positive |
| 20 | `claude-sonnet-4-5-20250929` | list/catalog | false positive |
| 23 | `gpt-4o-2024-08-06` | list/catalog | false positive (borderline) |
| 24 | `gpt-4o-2024-08-06` | list/catalog | false positive (borderline) |
| 25 | `gpt-4o-2024-11-20` | list/catalog | false positive (borderline) |
| 26 | `gpt-4o-2024-11-20` | list/catalog | false positive (borderline) |
| 27 | `gpt-4o-mini-2024-07-18` | list/catalog | false positive (borderline) |
| 28 | `gpt-4o-mini-2024-07-18` | list/catalog | false positive (borderline) |
| 29 | `gpt-4.1-2025-04-14` | list/catalog | false positive (borderline) |
| 30 | `gpt-4.1-2025-04-14` | list/catalog | false positive (borderline) |
| 31 | `gpt-4.1-mini-2025-04-14` | list/catalog | false positive (borderline) |
| 32 | `gpt-4.1-mini-2025-04-14` | list/catalog | false positive (borderline) |

Because GitHub search rankings change over time, re-running the script later will return slightly different counts; the script parameters and reference date are stored inside `public-scan-summary.json`.
