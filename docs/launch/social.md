# X & LinkedIn Drafts

Attach a PNG render or screenshot of `docs/demo.svg` with each launch post.

## X — Launch Thread (Tue 2027-01-05, 14:30 UTC)

**Post 1/3:**
OpenAI shuts down `gpt-4o` and `gpt-4.1` on Jan 14 (`claude-opus-4-5` follows on Jan 22).

We scanned 28 held-out active public GitHub repos (>=500 stars) matching `openai` or `anthropic` in README, description, or topics:
- 3/28 repos (10.7%) had retiring model references (17 references total; 4 in files with incompatible replacement parameters)
- Blind automated review of all 17 findings: 1/17 real model call (7/17 counting borderline cases)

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
npx github:Joaquincuevas/deadcall check .
```

https://github.com/Joaquincuevas/deadcall

---

## LinkedIn — Launch Post (Tue 2027-01-05, 14:30 UTC)

OpenAI shuts down `gpt-4o` and `gpt-4.1` on January 14, and Anthropic retires `claude-opus-4-5` on January 22.

Model IDs tend to hide in `.env` files, YAML configs, CI scripts, and older services until production starts returning 404s. Worse, swapping the model string blindly often causes immediate HTTP 400s — for example, `gpt-6-luna` rejects `temperature`, `top_p`, `logprobs`, and `max_tokens` under its default reasoning effort, and `claude-opus-5-6` rejects sampling parameters and legacy `budget_tokens`.

To see how common this is, I scanned 28 held-out active public GitHub repositories (>=500 stars, <=50 MB, pushed since June 2025) matching `openai` or `anthropic` in README, description, or topics:
- 3 of 28 repos (10.7%) had retiring model references (17 references total; 4 in files that also use a parameter the replacement may reject).
- In a blind automated review of all 17 findings, 1/17 was a real model call (borderline; 7/17 counting all borderline cases).

I just open-sourced **deadcall** (MIT) — an open YAML retirement registry, local CLI, and GitHub Action. It scans your repo offline with no API key, fails CI before a shutdown date hits, and refuses to auto-rewrite files with incompatible parameters.

Repo & reproducible scan script: https://github.com/Joaquincuevas/deadcall

If you want to contribute, adding a provider retirement is a single YAML file — there are 10 `good first issue` tickets open for OpenAI, Anthropic, and Gemini models.
