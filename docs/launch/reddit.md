# Reddit Drafts & Subreddit Rules

Checked live subreddit rules in December 2026. Always re-read the sidebar right before posting in case a rule changed.

## Rule check summary

| Subreddit | Self-promo stance | Plan |
| --- | --- | --- |
| `r/OpenAI` | Direct self-promotional link posts are not allowed; self-promo must stay <=10% of account activity. | Post as a **text post** whose main value is the 2027-01-14 migration checklist and `gpt-6-luna` parameter traps; mention `deadcall` briefly at the end. |
| `r/ClaudeAI` | Free/open-source tools built for Claude are allowed; OP needs >100 karma, minimal promotional tone, and detailed technical context. | Post as a **text post** focused on `claude-opus-4-5` (2027-01-22) and `claude-opus-5-6` parameter 400s. |
| `r/opensource` | Allowed with OSI license (`MIT`), required flair, and <10% self-promo ratio; write in your own words. | Post with flair inviting YAML registry contributors (`good first issue`). |
| `r/node` | Open-source Node tooling welcome when technical and concise. | Post highlighting the Node 20+ CLI (`node:test`, single dependency `yaml`). |
| `r/Python` | **Rule 1 bans standalone showcase posts** (especially AI/API tools); showcases go in the monthly showcase thread. | **Do NOT create a standalone post.** Add a short comment in the monthly showcase thread only. |
| `r/programming`, `r/typescript`, `r/LocalLLaMA` | `r/programming` bans "I Made This" promo; `r/typescript` requires TS-specific utility; `r/LocalLLaMA` is for local models. | **Skip.** |

---

## 1. `r/OpenAI` (Text post — Thu 2027-01-07)

**Title:** `gpt-4o` and `gpt-4.1` shut down on Jan 14 — parameter gotchas when moving to `gpt-6-luna`

**Body:**

~~~~text
Reminder for anyone still pinning `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, or `gpt-4.1-mini` (including dated snapshots like `gpt-4o-2024-08-06`, `gpt-4o-2024-11-20`, `gpt-4.1-2025-04-14`): OpenAI's deprecations page lists their shutdown date as **2027-01-14**, with `gpt-6-luna` as the recommended replacement:
https://developers.openai.com/api/docs/deprecations

If you are migrating this week, swapping the model string alone will return HTTP 400 on a lot of existing calls:

1. `gpt-6-luna` defaults to `medium` reasoning effort and rejects `temperature`, `top_p`, `logprobs`, and `top_logprobs` unless you explicitly set `reasoning_effort: "none"`.
2. `max_tokens` is rejected; use `max_completion_tokens` (Chat Completions) or `max_output_tokens` (Responses API).
3. Function calling (`tools`) on Chat Completions requires `reasoning_effort: "none"`, or switching to the Responses API.

I ran a reproducible scan across a small held-out sample of 28 active public GitHub repos (>=500 stars, <=50 MB, pushed since June 2025) matching `openai` or `anthropic` in README, description, or topics: 8 of 28 repos had retiring model calls (38 findings total: 22 calls — 9 auto-fixable, 9 blocked by incompatible parameters, 4 without an automatic replacement — plus 16 warnings). In a blind automated AI review of all 38 findings, 19/22 calls were real (86%) and 4/16 warnings were real calls (fallback expressions like `or "gpt-4o"`). Small sample caveat: 28 repos is small, and one repo accounts for 23 of the 38 findings.

If it helps anyone audit their own repos (including `.env` and YAML configs), you can run `npx deadcall check .` locally — it's a small open-source Node 20+ CLI + GitHub Action that flags upcoming shutdowns and refuses to auto-rewrite files with incompatible parameters: https://github.com/Joaquincuevas/deadcall (MIT, runs offline, no API key).
~~~~

---

## 2. `r/opensource` (Text post with flair — Fri 2027-01-08)

**Title:** `deadcall` (MIT): open YAML registry + CLI + GitHub Action to catch API model shutdowns before they break prod

**Body:**

~~~~text
I just made `deadcall` public (MIT license): https://github.com/Joaquincuevas/deadcall

It scans code and config files (`.js`, `.ts`, `.py`, `.json`, `.env`, `.yml`, `.toml`, `.ini`) for API models with scheduled shutdown dates (like `gpt-4o`/`gpt-4.1` on 2027-01-14 and `claude-opus-4-5` on 2027-01-22), reports days remaining, and can safely rewrite model IDs when no incompatible parameters are present in the file.

Why I'm posting here: the registry is designed so adding a new retirement record is **one YAML file** backed by an official provider doc link — no JavaScript required. There are open `good first issue` tickets (OpenAI, Anthropic, and Gemini records, plus Python/TS examples and docs) and `help wanted` tickets (`.ipynb` support, provider-prefixed model IDs).

Happy to review PRs quickly and help first-time contributors get a clean merge.
~~~~

---

## 3. `r/ClaudeAI` (Text post — Mon 2027-01-11)

**Title:** Reminder: `claude-opus-4-5` retires on Jan 22 — what to watch out for when migrating to `claude-opus-5-6`

**Body:**

~~~~text
Anthropic's deprecations page lists `claude-opus-4-5` as retiring on **2027-01-22**, with `claude-opus-5-6` as the replacement:
https://platform.claude.com/docs/en/about-claude/model-deprecations

Two things that break if you only swap the model string:

- Sampling parameters (`temperature`, `top_p`, `top_k`) return HTTP 400 on `claude-opus-5-6` and need to be removed.
- Legacy `budget_tokens` thinking configs need to be migrated to adaptive thinking (`thinking: { type: "adaptive" }`).

I built a free, MIT-licensed local CLI and GitHub Action (`deadcall`) that scans repos (`.py`, `.ts`, `.js`, `.env`, `.yml`, `.json`) for retiring Anthropic and OpenAI model IDs and skips auto-rewriting any file that still passes parameters the replacement rejects: https://github.com/Joaquincuevas/deadcall

Runs locally with Node 20+, no API key needed. If you want to add more Anthropic retirements to the YAML registry, there are open `good first issue` tickets for `claude-3-5-haiku` and `claude-sonnet-4`.
~~~~

---

## 4. `r/node` (Text post — Tue 2027-01-12)

**Title:** Built a tiny Node 20+ CLI and GitHub Action (`deadcall`) to flag retiring AI API models before shutdown

**Body:**

~~~~text
Built a small open-source Node 20+ CLI + composite GitHub Action with a single runtime dependency (`yaml`) and `node:test`: https://github.com/Joaquincuevas/deadcall

It scans code and config files for API models with scheduled shutdown dates (starting with OpenAI's 2027-01-14 `gpt-4o`/`gpt-4.1` shutdown and Anthropic's 2027-01-22 `claude-opus-4-5` retirement) and uses file-level regex `blockers` so `npx deadcall fix .` only rewrites calls that won't immediately 400 on the replacement model.

Feedback on the scanner edge cases or `--format json` / `--format sarif` output is very welcome.
~~~~

---

## 5. `r/Python` Monthly Showcase Thread (Comment ONLY — Tue 2027-01-12)

~~~~text
**deadcall** — open YAML registry, local CLI, and GitHub Action that catches retiring AI API model IDs (like `gpt-4o`/`gpt-4.1` shutting down 2027-01-14 and `claude-opus-4-5` on 2027-01-22) across `.py`, `.env`, `.yml`, `.toml`, and JS/TS files. Refuses to auto-rewrite files that pass parameters the replacement model rejects (such as `temperature` or `max_tokens` on `gpt-6-luna`). MIT license, runs offline with Node 20+: https://github.com/Joaquincuevas/deadcall (also looking for Python example contributions in issue #8).
~~~~
