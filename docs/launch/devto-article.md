---
title: "OpenAI shuts down gpt-4o and gpt-4.1 on Jan 14 — why blind find-and-replace breaks migrations"
published: false
description: "OpenAI shuts down gpt-4o and gpt-4.1 on Jan 14. Why blind find-and-replace hits HTTP 400s on gpt-6-luna, plus a reproducible scan of 28 active public repos."
tags: openai, anthropic, opensource, devops
---

OpenAI shuts down `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini` (including their dated snapshots) on **2027-01-14**, recommending `gpt-6-luna` ([official deprecations](https://developers.openai.com/api/docs/deprecations)). Eight days later, on **2027-01-22**, Anthropic retires `claude-opus-4-5` in favor of `claude-opus-5-6` ([official deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations)).

Hardcoded model strings hide in `.env` files, YAML configs, CI workflows, and utility scripts. Waiting for production 404s is painful — but doing a blind find-and-replace often turns a future 404 into an immediate **HTTP 400**.

## The parameter traps

Checking the official model docs before migrating surfaces real breaking changes:

- **`gpt-6-luna`** defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, and `top_logprobs` unless `reasoning_effort` is set to `"none"`. It also rejects `max_tokens` (use `max_completion_tokens` or `max_output_tokens`), and Chat Completions function calling requires `reasoning_effort: "none"` (or the Responses API).
- **`claude-opus-5-6`** rejects sampling parameters (`temperature`, `top_p`, `top_k`) and legacy `budget_tokens` thinking configs (use adaptive thinking instead).

## What we found in 28 active public repos

To measure how often this shows up in the wild, I wrote a reproducible script (`scripts/scan-public-repos.mjs` in [deadcall](https://github.com/Joaquincuevas/deadcall)) that shallow-clones active public GitHub repositories (`>=500` stars, `<=50 MB`, pushed since `2025-06-01`, non-fork, non-archived) matching `openai` or `anthropic` in README, description, or topics, and outputs only anonymized aggregate counts (measured against `src/` commit `6e91605` on 28 held-out repositories):

- **3 of 28 repos (10.7%)** had retiring model references (**17** references total: **10** auto-fixable, **4** in files that also use a parameter the replacement may reject, and **3** without an automatic replacement).
- In a blind **automated review** of all 17 findings (no sampling), counting only code that calls the model as a true positive: **1 / 17** was a real model call (borderline, in 1 of the 28 repos) and **16 / 17** were false positives (**4** migrations/comparisons, **5** doc or error/log message strings, **3** lists/patterns, and **4** example config files; **7 / 17** counting all borderline cases as hits).

## Catching shutdowns locally and in CI

I open-sourced [deadcall](https://github.com/Joaquincuevas/deadcall) (MIT) — an open YAML registry, local Node 20+ CLI, and GitHub Action. No API key is needed and no code leaves your machine.

Run a one-line check against your repo:

```bash
npx github:Joaquincuevas/deadcall check .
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
