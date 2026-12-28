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
- `--audit-out` writes local-only JSONL rows outside the repo so a maintainer can manually inspect a sample for false positives and delete the file afterward.

## Baseline run (2026-12-28)

Query filters: public, non-fork, non-archived repositories with `>= 500` stars, `<= 50,000 KB`, pushed since `2025-06-01`, matching `openai` or `anthropic` in README, description, or topics (deduplicated across queries).

| Metric | Value |
| --- | --- |
| Repositories discovered and scanned | 28 (0 failed clones) |
| Repositories with any finding | 10 / 28 (35.7%) |
| Repositories with non-test findings | 8 / 28 (28.6%) |
| Repositories with a shutdown within 30 days | 9 / 28 (32.1%) |
| Repositories with `DC-2027-0001` (`gpt-4o`/`gpt-4.1`, shuts down `2027-01-14`) | 8 / 28 (28.6%) total; 6 / 28 (21.4%) non-test |
| Total findings | 246 (107 non-test, 139 in test/fixture paths) |
| Auto-fixable vs blocked (file-level parameter check) | 140 auto-fixable, 103 of 246 matches (41.9%; 139 of 246 are in tests or fixtures) in files that also use a parameter the replacement may reject, 3 manual-only |

## Manual sample review (false-positive check)

A stratified sample of 30 findings (up to 2 per matched model ID) from `/tmp/deadcall-audit.jsonl` was reviewed by hand before deleting the local audit file:

- **16 / 30**: live default models, direct API calls, CI workflow requests, or user-facing model catalogs.
- **9 / 30**: test fixtures or test assertions referencing retiring model IDs.
- **4 / 30**: model-family classification checks (for example `startswith("gpt-5")` or tuple markers for `"o3"`). All 4 were in files flagged as blocked, so `deadcall fix` would not rewrite them.
- **0 / 30**: unrelated non-LLM false positives.

Because GitHub search rankings change over time, re-running the script later will return slightly different counts; the script parameters and reference date are stored inside `public-scan-summary.json`.
