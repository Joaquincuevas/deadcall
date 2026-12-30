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

## What we found in a small sample of 28 active public repos

To measure how often this shows up in the wild, I wrote a reproducible script (`scripts/scan-public-repos.mjs` in [deadcall](https://github.com/Joaquincuevas/deadcall)) that shallow-clones active public GitHub repositories (`>=500` stars, `<=50 MB`, pushed since `2025-06-01`, non-fork, non-archived) matching `openai` or `anthropic` in README, description, or topics, and outputs only anonymized aggregate counts (measured on detector commit `4b487de` across 28 held-out repositories):

- **8 of 28 repos (28.6%)** had retiring model calls (**38** findings total: **22** calls — **9** auto-fixable, **9** blocked by incompatible parameters, **4** without an automatic replacement — plus **16** low-confidence warnings).
- In a blind **automated AI review** of all 38 findings (seed `20261229`): **19 / 22** calls were real model calls (**86%**), and **4 / 16** warnings were real calls (**4 of 23** real calls stayed warnings only, all fallback expressions like `or "gpt-4o"`).
- **Sample caveat**: 28 repositories is a small sample, and a single repository accounts for **23 of the 38** findings.

## Catching shutdowns locally and in CI

I open-sourced [deadcall](https://github.com/Joaquincuevas/deadcall) (MIT) — an open YAML registry, local Node 20+ CLI, and GitHub Action. No API key is needed and no code leaves your machine.

Run a one-line check against your repo:

```bash
npx deadcall check .
```

Or fail CI when a model is within 30 days of shutdown:

```yaml
- uses: actions/checkout@v4
- uses: Joaquincuevas/deadcall@main
  with:
    fail-within: 30
```

When you run `npx deadcall fix .`, it rewrites safe model IDs and skips any file that matches a parameter blocker, printing the exact reason and official documentation link.

## Help grow the registry

Each retirement is a single YAML file verified against an official provider page — no JavaScript required. There are open `good first issue` tickets for additional OpenAI, Anthropic, and Gemini retirements if you want to make a quick first contribution: https://github.com/Joaquincuevas/deadcall/issues
