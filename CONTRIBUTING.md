# Contributing

Thanks for helping. First-time contributors are welcome.

## Setup (local)

Node 20 or newer.

```bash
npm install
npm test
```

You can also open the repository in GitHub Codespaces (**Code -> Codespaces**), which installs everything for you.

## No local setup (GitHub web editor)

You can add a retirement record right from your browser without installing Node or Git:

1. Open the provider folder on GitHub (for example, `registry/openai/`).
2. Click **Add file -> Create new file** (GitHub automatically forks the repo for you).
3. Name the file with the exact ID from the issue (for example, `DC-2027-0008.yml`) and paste your YAML record.
4. Click **Commit changes...** and open a pull request. GitHub Actions CI runs `npm test` on your pull request (on your first one, a maintainer approves the run).

## Add a retirement

1. Create `registry/<provider>/<ID>.yml` using the exact ID assigned in the issue (for example, `DC-2027-0008.yml`), or `DC-<shutdown year>-<next number>.yml` if you are opening a new retirement without an issue. Follow [docs/record-format.md](docs/record-format.md).
2. `source` must be the provider's **official** page. Open it and copy the date
   and model IDs from it. Set `verified` to the day you checked.
3. Set `replacement: null` if there is no one-to-one replacement.
4. Check what else breaks besides the name, and add it as a `blockers` entry
   with a link to the official guide in your pull request.
5. Run `npm test` (or let CI run it if you used the GitHub web editor).

Please don't edit `README.md`; maintainers add the table row after the merge, so parallel pull requests don't conflict.

## Rules

- One record or one fix per pull request.
- Every change to detection or fixing needs a test that fails before it.
- Fixes are proposed as pull requests and reviewed by a person, never merged automatically.
- Comment on an issue before you start, so two people don't do the same work.
- A claim with no pull request after 3 days is open to others again.
- AI tools are welcome. You must be able to explain every line, and dates and
  model IDs must come from the official page you opened, not from a model.

Questions? Ask in [Discussions](https://github.com/Joaquincuevas/deadcall/discussions).
