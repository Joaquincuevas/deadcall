# Directory & Awesome-List Entries (Drafts)

Do not submit automatically. Joaquin reviews and opens each PR manually according to [calendar.md](calendar.md).

---

## 1. `up-for-grabs.net`

- **Target repo:** `https://github.com/up-for-grabs/up-for-grabs.net` (branch `gh-pages`)
- **File to add:** `_data/projects/deadcall.yml`
- **Validation command (optional locally):** `bundle exec ruby scripts/validate_data_files.rb`

```yaml
name: deadcall
desc: Find and fix API calls with a shutdown date. Open YAML registry, CLI, and GitHub Action.
site: https://github.com/Joaquincuevas/deadcall
tags:
  - javascript
  - node.js
  - yaml
  - cli
  - github-actions
  - static-analysis
  - llm
upforgrabs:
  name: good first issue
  link: https://github.com/Joaquincuevas/deadcall/labels/good%20first%20issue
```

---

## 2. `goodfirstissue.dev`

- **Target repo:** `https://github.com/deepsourcecorp/good-first-issue`
- **File to edit:** `data/repositories.toml` (insert alphabetically inside `repositories = [...]`)
- **Check before submitting:** confirm `good first issue` label has at least 3 open issues (currently 10 open).

```toml
"Joaquincuevas/deadcall",
```

---

## 3. Awesome Lists (submit after initial community traction)

Check each list's `CONTRIBUTING.md` before opening a PR (some require a minimum star count or age, and all require alphabetical order and a concise description without trailing marketing hype).

### `sindresorhus/awesome-nodejs` (Section: Command-line utilities)
```markdown
- [deadcall](https://github.com/Joaquincuevas/deadcall) - Find and fix API calls before their shutdown date breaks production.
```

### `agarrharr/awesome-cli-apps` (Section: Development)
```markdown
- [deadcall](https://github.com/Joaquincuevas/deadcall) - Find and fix retiring AI API model calls in code and config files using an open YAML registry.
```

### `sdras/awesome-actions` (Section: Code Quality / CI)
```markdown
- [deadcall](https://github.com/Joaquincuevas/deadcall) - Fail CI when a codebase calls an API model approaching its shutdown date.
```

### `Hannibal046/Awesome-LLM` or `e2b-dev/awesome-ai-sdks` (Section: Tools / Developer Utilities)
```markdown
- [deadcall](https://github.com/Joaquincuevas/deadcall) - Open YAML registry, local CLI, and GitHub Action to detect and safely migrate retiring LLM API models.
```
