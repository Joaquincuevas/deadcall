---
title: "OpenAI shuts down gpt-4o and gpt-4.1 on Jan 14 — why blind find-and-replace breaks migrations"
published: false
description: "We scanned 28 active public repos matching openai or anthropic in README, description, or topics. 103 of 246 string references (41.9%; 139 in tests or fixtures) were in files that also use a parameter the replacement may reject."
tags: openai, anthropic, opensource, devops
---

OpenAI shuts down `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini` (including their dated snapshots) on **2027-01-14**, recommending `gpt-6-luna` ([official deprecations](https://developers.openai.com/api/docs/deprecations)). Eight days later, on **2027-01-22**, Anthropic retires `claude-opus-4-5` in favor of `claude-opus-5-6` ([official deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations)).

Hardcoded model strings hide in `.env` files, YAML configs, CI workflows, and utility scripts. Waiting for production 404s is painful — but doing a blind find-and-replace often turns a future 404 into an immediate **HTTP 400**.

## The parameter traps

Checking the official model docs before migrating surfaces real breaking changes:

- **`gpt-6-luna`** defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, and `top_logprobs` unless `reasoning_effort` is set to `"none"`. It also rejects `max_tokens` (use `max_completion_tokens` or `max_output_tokens`), and Chat Completions function calling requires `reasoning_effort: "none"` (or the Responses API).
- **`claude-opus-5-6`** rejects sampling parameters (`temperature`, `top_p`, `top_k`) and legacy `budget_tokens` thinking configs (use adaptive thinking instead).

## What we found in 28 active public repos

To measure how often this shows up in the wild, I wrote a reproducible script (`scripts/scan-public-repos.mjs` in [deadcall](https://github.com/Joaquincuevas/deadcall)) that shallow-clones active public GitHub repositories (`>=500` stars, `<=50 MB`, pushed since `2025-06-01`, non-fork, non-archived) matching `openai` or `anthropic` in README, description, or topics, and outputs only anonymized aggregate counts:

- **10 of 28 repos (35.7%)** had at least one retiring model string reference (246 total references, not verified API calls: 107 non-test, 139 in tests or fixtures).
- **8 of 28 repos (28.6%)** had string references **outside test files** (107 non-test references), and **6 of 28 (21.4%)** had non-test `gpt-4o`/`gpt-4.1` references.
- **103 of 246 references (41.9%; 139 of 246 are in tests or fixtures)** were in files that also use a parameter the replacement may reject.

In a blind automated review of 30 findings from a 2026-12-29 re-scan (2 per baseline model ID — the original 2026-12-28 sample was not saved, and this stratified sample is not extrapolable to the 246 references), counting only code that calls the model as a true positive: **3 / 30** were true positives and **27 / 30** were false positives (**13** model lists/catalogs, **10** tests, and **4** model-name comparisons; 13 of those 27 were borderline, which would be **16 / 30** if counted as hits).

*Note on scope:* Both the 2026-12-28 baseline scan and the 2026-12-29 sample ran against `src/scan.js` at commit `eaf78f5` (`src/` unchanged since `42e8c40`) — these are **pre-#32 numbers**. PR #32 changes detection, so if it is merged, these totals will no longer describe the tool and need to be re-measured on a different set of repositories.

## Catching shutdowns locally and in CI

I open-sourced [deadcall](https://github.com/Joaquincuevas/deadcall) (MIT) — an open YAML registry, local Node 20+ CLI, and GitHub Action. No API key is needed and no code leaves your machine.

Run a one-line check against your repo:

```bash
d=$(mktemp -d) && git clone --depth 1 https://github.com/Joaquincuevas/deadcall "$d" && npm --prefix "$d" install --omit=dev --silent && node "$d/bin/deadcall.js" check .
```

Or fail CI when a model is within 30 days of shutdown:

```yaml
- uses: actions/checkout@v4
- uses: Joaquincuevas/deadcall@main
  with:
    fail-within: 30
```

When you run `deadcall fix .`, it rewrites safe model IDs and skips any file that matches a parameter blocker, printing the exact reason and official documentation link.

## Help grow the registry

Each retirement is a single YAML file verified against an official provider page — no JavaScript required. There are open `good first issue` tickets for additional OpenAI, Anthropic, and Gemini retirements if you want to make a quick first contribution: https://github.com/Joaquincuevas/deadcall/issues
