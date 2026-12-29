# Ready-to-submit GitHub outreach

The GitHub integration token is scoped only to `Joaquincuevas/deadcall` (HTTP 403 on external forks/PRs and on enabling Discussions). Everything below is verified, tested, and ready to publish from Joaquin's GitHub account.

## 1. Verified external fix PRs (2 repos, both tested)

| Repo | Target branch | Patch | PR text | Tests run |
|---|---|---|---|---|
| `verygoodplugins/automem` | `develop` | `prs/verygoodplugins-automem.patch` | `prs/verygoodplugins-automem.md` | 28/28 pytest passed (incl. `gpt-6-luna` / `gpt-6.2-sol` param tests), `flake8` & `black --line-length 100` clean |
| `wendy7756/AI-Video-Transcriber` | `main` | `prs/wendy7756-AI-Video-Transcriber.patch` | `prs/wendy7756-AI-Video-Transcriber.md` | 22/22 pytest passed (incl. `gpt-6-luna` / `gpt-6.2-sol` param tests) |

Note: `lusor-ai/lusor` was also inspected (`apps/agent-service/src/local-video-scrape.ts` defaults to `gpt-4o-mini`), but was excluded here because its `AGENTS.md` requires signing Lusor CLA v1.0, DCO sign-off, and running its Bun/workspace check suite.

## 2. Directories and awesome lists (only where criteria are met today)

- **Eligible today:**
  - `up-for-grabs/up-for-grabs.net`: `directories/up-for-grabs.yml` (add as `_data/projects/deadcall.yml`).
  - `sdras/awesome-actions`: `directories/awesome-actions.md`.
- **Skipped today (criteria not met):**
  - `goodfirstissue.dev`: requires >= 10 contributors (`deadcall` currently has 1).
  - `sindresorhus/awesome-nodejs`: requires > 30 days old and >= 100 stars.
  - `agarrharr/awesome-cli-apps`: requires > 3 months old and > 20 stars, and does not accept AI-generated PRs.

## 3. Discussions on `Joaquincuevas/deadcall`

Discussions are currently disabled (`has_discussions: false`). After enabling them in **Settings -> General -> Features -> Discussions**, paste the 3 drafts in `discussions/discussions.md` (Welcome, Roadmap, and Missing model request).
