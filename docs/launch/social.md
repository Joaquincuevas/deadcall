# X & LinkedIn Drafts

Attach a screenshot of `docs/demo.svg` to each launch post.

## X — Launch Thread (Tue 2027-01-05)

**Post 1/3:**

~~~~text
OpenAI shuts down gpt-4o and gpt-4.1 on Jan 14. Anthropic retires claude-opus-4-5 on Jan 22.

I built deadcall to find those model IDs in your code:

npx deadcall check .

https://github.com/Joaquincuevas/deadcall
~~~~

**Post 2/3:**

~~~~text
In a small sample of 28 public repos, 8 had retiring model calls. 9 of the 22 calls were blocked by parameters the replacement rejects.

One repo holds 23 of the 38 findings. Reviewed by AI, not by hand.
~~~~

**Post 3/3:**

~~~~text
Blind find-and-replace can turn a future 404 into a 400: gpt-6-luna rejects temperature and max_tokens by default.

npx deadcall fix . rewrites safe calls and explains the rest.

Adding a retirement is 1 YAML file. PRs welcome.
~~~~

---

## X — 24h Shutdown Reminder (Wed 2027-01-13)

~~~~text
gpt-4o, gpt-4o-mini, gpt-4.1 and gpt-4.1-mini shut down tomorrow (Jan 14).

Check your repo (Node 20+, no API key):

npx deadcall check .

https://github.com/Joaquincuevas/deadcall
~~~~

---

## LinkedIn — Launch Post (Tue 2027-01-05)

~~~~text
OpenAI shuts down gpt-4o and gpt-4.1 on January 14, and Anthropic retires claude-opus-4-5 on January 22.

Model IDs tend to hide in .env files, YAML configs, CI scripts, and older services until production starts returning 404s. Worse, swapping the model string blindly often causes immediate HTTP 400s — for example, gpt-6-luna rejects temperature, top_p, logprobs, and max_tokens under its default reasoning effort, and claude-opus-5-6 rejects sampling parameters and legacy budget_tokens.

To see how common this is, I scanned a small held-out sample of 28 active public GitHub repositories (>=500 stars, <=50 MB, pushed since June 2025) matching openai or anthropic in README, description, or topics:
- 8 of 28 repos (28.6%) had retiring model calls (38 findings total: 22 calls — 9 auto-fixable, 9 blocked by incompatible parameters, 4 without an automatic replacement — plus 16 low-confidence warnings).
- In a blind automated AI review of all 38 findings, 19/22 calls were real (86%) and 4/16 warnings were real calls (fallback expressions like or "gpt-4o").
- Sample caveat: 28 repos is a small sample, and a single repo accounts for 23 of the 38 findings.

I just open-sourced deadcall (MIT) — an open YAML retirement registry, local CLI (npx deadcall check .), and GitHub Action. It scans your repo offline with no API key, fails CI before a shutdown date hits, and refuses to auto-rewrite files with incompatible parameters.

Repo & reproducible scan script: https://github.com/Joaquincuevas/deadcall

If you want to contribute, adding a provider retirement is a single YAML file — there are good first issue tickets open for OpenAI, Anthropic, and Gemini models.
~~~~
