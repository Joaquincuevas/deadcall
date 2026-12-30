# X & LinkedIn Drafts

Attach a PNG render or screenshot of `docs/demo.svg` with each launch post.

## X — Launch Thread (Tue 2027-01-05, 14:30 UTC)

**Post 1/3:**
OpenAI shuts down `gpt-4o` and `gpt-4.1` on Jan 14 (`claude-opus-4-5` follows on Jan 22).

In a small held-out sample of 28 active public GitHub repos (>=500 stars) matching `openai` or `anthropic`:
- 8/28 repos (28.6%) had retiring model calls (38 findings: 22 calls — 9 auto-fixable, 9 blocked by parameters, 4 without replacement — + 16 warnings; 1 repo had 23/38)
- Blind automated AI review of all 38: 19/22 calls real (86%), 4/16 warnings were real fallback calls

Try `npx deadcall check .`: https://github.com/Joaquincuevas/deadcall

**Post 2/3:**
A blind find-and-replace turns a future 404 into an immediate 400.

`gpt-6-luna` defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, and `max_tokens`.

`npx deadcall fix .` rewrites safe calls and leaves blocked files untouched, explaining why with the official doc link.

**Post 3/3:**
It runs locally (Node 20+, no API key, nothing leaves your machine) and ships as a GitHub Action that fails CI when a model shuts down within N days.

Adding a retirement is 1 YAML file — 10 `good first issue` tickets are open for OpenAI, Anthropic, and Gemini records.

---

## X — 24h Shutdown Reminder (Wed 2027-01-13, 14:00 UTC)

`gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini` shut down tomorrow (2027-01-14).

Check your repo locally in one line (Node 20+, no API key):

```bash
npx deadcall check .
```

https://github.com/Joaquincuevas/deadcall

---

## LinkedIn — Launch Post (Tue 2027-01-05, 14:30 UTC)

OpenAI shuts down `gpt-4o` and `gpt-4.1` on January 14, and Anthropic retires `claude-opus-4-5` on January 22.

Model IDs tend to hide in `.env` files, YAML configs, CI scripts, and older services until production starts returning 404s. Worse, swapping the model string blindly often causes immediate HTTP 400s — for example, `gpt-6-luna` rejects `temperature`, `top_p`, `logprobs`, and `max_tokens` under its default reasoning effort, and `claude-opus-5-6` rejects sampling parameters and legacy `budget_tokens`.

To see how common this is, I scanned a small held-out sample of 28 active public GitHub repositories (>=500 stars, <=50 MB, pushed since June 2025) matching `openai` or `anthropic` in README, description, or topics:
- 8 of 28 repos (28.6%) had retiring model calls (38 findings total: 22 calls — 9 auto-fixable, 9 blocked by incompatible parameters, 4 without an automatic replacement — plus 16 low-confidence warnings).
- In a blind automated AI review of all 38 findings, 19/22 calls were real (86%) and 4/16 warnings were real calls (fallback expressions like `or "gpt-4o"`).
- Sample caveat: 28 repos is a small sample, and a single repo accounts for 23 of the 38 findings.

I just open-sourced **deadcall** (MIT) — an open YAML retirement registry, local CLI (`npx deadcall check .`), and GitHub Action. It scans your repo offline with no API key, fails CI before a shutdown date hits, and refuses to auto-rewrite files with incompatible parameters.

Repo & reproducible scan script: https://github.com/Joaquincuevas/deadcall

If you want to contribute, adding a provider retirement is a single YAML file — there are 10 `good first issue` tickets open for OpenAI, Anthropic, and Gemini models.
