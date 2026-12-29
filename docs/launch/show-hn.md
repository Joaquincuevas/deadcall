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

Hi HN, I built `deadcall` to catch retiring AI model IDs in code and config files before their shutdown date breaks production.

OpenAI is shutting down `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini` on 2027-01-14 (https://developers.openai.com/api/docs/deprecations), and Anthropic is retiring `claude-opus-4-5` on 2027-01-22 (https://platform.claude.com/docs/en/about-claude/model-deprecations). Model names tend to hide in `.env` files, YAML configs, CI workflows, and scripts until requests start returning 404s.

The trap is that a blind find-and-replace often turns a future 404 into an immediate 400:

- `gpt-6-luna` defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, `top_logprobs` (unless `reasoning_effort` is `"none"`), and `max_tokens`.
- `claude-opus-5-6` rejects sampling parameters and legacy `budget_tokens` thinking configs.

So `deadcall` pairs an open YAML registry with parameter `blockers`. Running `deadcall check .` reports upcoming shutdowns (and fails CI via the GitHub Action when a model is within `--fail-within` days). Running `deadcall fix .` rewrites safe calls and leaves files with incompatible parameters untouched, printing the exact reason and official doc link. It runs locally with Node 20+, needs no API key, and sends nothing off your machine.

To test it on real codebases, I scanned 28 active public GitHub repos (>=500 stars, <=50 MB, pushed since 2025-06-01, non-fork, non-archived) matching `openai` or `anthropic` in README, description, or topics (script and anonymized counts are in `scripts/scan-public-repos.mjs` and `docs/public-scan-summary.json`):

- 10 of 28 repos (35.7%) had at least one retiring model string reference (246 total references, not verified API calls; 8 of 28 in non-test files; 6 of 28 with non-test `gpt-4o`/`gpt-4.1` references).
- 103 of 246 references (41.9%; 139 of 246 are in tests or fixtures) were in files that also use a parameter the replacement may reject, so `fix` refused to touch them.
- In a blind automated review of 30 findings from a 2026-12-29 re-scan (2 per baseline model ID; the original 2026-12-28 sample was not saved and this sample is not extrapolable to the 246 references), counting only code that calls the model as a true positive: 3/30 were true positives and 27/30 were false positives (13 lists/catalogs, 10 tests, 4 name comparisons; 13 of those were borderline, or 16/30 if counted as hits).
- Scope note: both the baseline scan and the sample ran against `src/scan.js` at commit `eaf78f5` (`src/` unchanged since `42e8c40`), prior to PR #32. Because #32 changes detection, if it is merged these totals will no longer describe the tool and must be re-measured on a different set of repositories.

Known limits: it matches exact model IDs in quoted strings (skipping full-line comments) and bare config values, so it won't catch dynamically built strings, and blockers inspect the whole file conservatively.

Adding a new retirement is a single YAML file (no JS needed), and there are open `good first issue` tickets for additional OpenAI, Anthropic, and Gemini retirements. Feedback on false positives, missing blockers, or output formats (JSON/SARIF is on the roadmap) is very welcome.
