# X & LinkedIn Drafts

Attach a PNG render or screenshot of `docs/demo.svg` with each launch post.

> **Draft note:** The 28-repo / 246-reference counts below are **pre-#32 numbers** measured against `src/scan.js` commit `eaf78f5` (`src/` unchanged since `42e8c40`). If PR #32 (which changes detection) is merged, these totals will no longer describe the tool and must be re-measured on a different set of repositories before publishing.

## X — Launch Thread (Tue 2027-01-05, 14:30 UTC)

**Post 1/3:**
OpenAI shuts down `gpt-4o` and `gpt-4.1` on Jan 14 (`claude-opus-4-5` follows on Jan 22).

We scanned 28 active public GitHub repos (>=500 stars) matching `openai` or `anthropic` in README, description, or topics:
- 28.6% (8/28) had retiring model ID string references in non-test files
- 103 of 246 references (not verified API calls; 41.9%, with 139 of 246 in tests or fixtures) were in files that also use a parameter the replacement may reject

I built `deadcall` to catch them before prod breaks: https://github.com/Joaquincuevas/deadcall

**Post 2/3:**
A blind find-and-replace turns a future 404 into an immediate 400.

`gpt-6-luna` defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, and `max_tokens`.

`deadcall fix` rewrites safe calls and leaves blocked files untouched, explaining why with the official doc link.

**Post 3/3:**
It runs locally (Node 20+, no API key, nothing leaves your machine) and ships as a GitHub Action that fails CI when a model shuts down within N days.

Adding a retirement is 1 YAML file — 10 `good first issue` tickets are open for OpenAI, Anthropic, and Gemini records.

---

## X — 24h Shutdown Reminder (Wed 2027-01-13, 14:00 UTC)

`gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini` shut down tomorrow (2027-01-14).

Check your repo locally in one line (Node 20+, no API key):

```bash
d=$(mktemp -d) && git clone --depth 1 https://github.com/Joaquincuevas/deadcall "$d" && npm --prefix "$d" install --omit=dev --silent && node "$d/bin/deadcall.js" check .
```

https://github.com/Joaquincuevas/deadcall

---

## LinkedIn — Launch Post (Tue 2027-01-05, 14:30 UTC)

OpenAI shuts down `gpt-4o` and `gpt-4.1` on January 14, and Anthropic retires `claude-opus-4-5` on January 22.

Model IDs tend to hide in `.env` files, YAML configs, CI scripts, and older services until production starts returning 404s. Worse, swapping the model string blindly often causes immediate HTTP 400s — for example, `gpt-6-luna` rejects `temperature`, `top_p`, `logprobs`, and `max_tokens` under its default reasoning effort, and `claude-opus-5-6` rejects sampling parameters and legacy `budget_tokens`.

To see how common this is, I scanned 28 active public GitHub repositories (>=500 stars, <=50 MB, pushed since June 2025) matching `openai` or `anthropic` in README, description, or topics:
- 8 of 28 repos (28.6%) still had retiring model string references outside test files (6 of 28 for `gpt-4o`/`gpt-4.1` alone).
- 103 of 246 references (not verified API calls; 41.9%, with 139 of 246 in tests or fixtures) were in files that also use a parameter the replacement may reject.

I just open-sourced **deadcall** (MIT) — an open YAML retirement registry, local CLI, and GitHub Action. It scans your repo offline with no API key, fails CI before a shutdown date hits, and refuses to auto-rewrite files with incompatible parameters.

Repo & reproducible scan script: https://github.com/Joaquincuevas/deadcall

If you want to contribute, adding a provider retirement is a single YAML file — there are 10 `good first issue` tickets open for OpenAI, Anthropic, and Gemini models.
