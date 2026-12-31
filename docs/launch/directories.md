# Directory & Awesome-List Entries (Drafts)

Do not submit automatically. Joaquin reviews and opens each PR manually according to [calendar.md](calendar.md).

---

## 1. `up-for-grabs.net`

- **[Open the new file, already filled in](https://github.com/up-for-grabs/up-for-grabs.net/new/gh-pages?filename=_data/projects/deadcall.yml&value=name%3A%20deadcall%0Adesc%3A%20Find%20and%20fix%20API%20calls%20with%20a%20shutdown%20date.%20Open%20YAML%20registry%2C%20CLI%2C%20and%20GitHub%20Action.%0Asite%3A%20https%3A%2F%2Fgithub.com%2FJoaquincuevas%2Fdeadcall%0Atags%3A%0A%20%20-%20javascript%0A%20%20-%20node.js%0A%20%20-%20yaml%0A%20%20-%20cli%0A%20%20-%20github-actions%0A%20%20-%20static-analysis%0A%20%20-%20llm%0Aupforgrabs%3A%0A%20%20name%3A%20good%20first%20issue%0A%20%20link%3A%20https%3A%2F%2Fgithub.com%2FJoaquincuevas%2Fdeadcall%2Flabels%2Fgood%2520first%2520issue%0A)**, then tap "Commit changes" and "Create pull request".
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

## 2. `goodfirstissue.dev` (not eligible yet)

Its [README](https://github.com/deepsourcecorp/good-first-issue#readme) asks for at least 10 contributors. Submit through the form linked there once deadcall has them.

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
