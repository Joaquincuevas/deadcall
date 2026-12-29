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

## Blind review sample

Because the held-out scan produced 17 findings (<= 50), all 17 findings were exported locally for blind review. Review verdicts are pending and will be added once completed.

Because GitHub search rankings change over time, re-running the script later will return slightly different counts; the script parameters, detector `src/` commit SHA, and reference date are stored inside `public-scan-summary.json`.
