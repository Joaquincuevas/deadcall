# Show HN Draft

## Title (76 chars)

```text
Show HN: deadcall – Find and fix API calls before their shutdown date
```

## URL

```text
https://github.com/Joaquincuevas/deadcall
```

## First comment (post immediately after submitting)

Hacker News does not allow AI-written text. Use this as notes and write the comment in your own words.

Hi HN, I built `deadcall` to catch retiring AI model IDs in code and config files before their shutdown date breaks production.

OpenAI is shutting down `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini` on 2027-01-14 (https://developers.openai.com/api/docs/deprecations), and Anthropic is retiring `claude-opus-4-5` on 2027-01-22 (https://platform.claude.com/docs/en/about-claude/model-deprecations). Model names tend to hide in `.env` files, YAML configs, CI workflows, and scripts until requests start returning 404s.

The trap is that a blind find-and-replace often turns a future 404 into an immediate 400:

- `gpt-6-luna` defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, `top_logprobs` (unless `reasoning_effort` is `"none"`), and `max_tokens`.
- `claude-opus-5-6` rejects sampling parameters and legacy `budget_tokens` thinking configs.

So `deadcall` pairs an open YAML registry with parameter `blockers`. Running `npx deadcall check .` reports upcoming shutdowns (and fails CI via the GitHub Action when a model is within `--fail-within` days). Running `npx deadcall fix .` rewrites safe calls and leaves files with incompatible parameters untouched, printing the exact reason and official doc link. It runs locally with Node 20+, needs no API key, and sends nothing off your machine.

To test it on real codebases, I scanned a small held-out sample of 28 active public GitHub repos (>=500 stars, <=50 MB, pushed since 2025-06-01, non-fork, non-archived) matching `openai` or `anthropic` in README, description, or topics (script and anonymized counts are in `scripts/scan-public-repos.mjs` and `docs/public-scan-summary.json`, measured on detector commit `4b487de`):

- 8 of 28 repos (28.6%) had retiring model calls: 38 findings total — 22 calls (9 auto-fixable, 9 blocked by incompatible parameters, 4 without an automatic replacement) plus 16 low-confidence warnings.
- In a blind automated AI review of all 38 findings (seed `20261229`): 19/22 calls were real model calls (86%), and 4/16 warnings were real calls (4 of 23 real calls stayed warnings only, all fallback expressions like `or "gpt-4o"`).
- Sample caveat: 28 repos is a small sample, and one repo accounts for 23 of the 38 findings.

Known limits: it matches exact model IDs in quoted strings (separating calls from warnings and skipping tests, price catalogs, comments, lists, and name comparisons) and bare config values, so it won't catch dynamically built strings, and blockers inspect the whole file conservatively.

Adding a new retirement is a single YAML file (no JS needed), and there are open `good first issue` tickets for additional OpenAI, Anthropic, and Gemini retirements. Feedback on false positives, missing blockers, or JSON/SARIF output is very welcome.
