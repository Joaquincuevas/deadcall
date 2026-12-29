# Ready-to-paste Discussions for `Joaquincuevas/deadcall`

Enable Discussions first: **Settings -> General -> Features -> Discussions**.

---

## 1. Welcome (Category: Announcements or General)

**Title:** Welcome to deadcall!

**Body:**

```markdown
Welcome to `deadcall`!

`deadcall` is an open YAML registry, CLI, and GitHub Action that catches retiring API models before they break production — and blocks automatic rewrites when the replacement model rejects parameters like `temperature` or `max_tokens`.

A few ways to get started:
- Run it on one of your repos using the quickstart in the [README](https://github.com/Joaquincuevas/deadcall#readme).
- Pick up a [`good first issue`](https://github.com/Joaquincuevas/deadcall/labels/good%20first%20issue) — most are small, self-contained YAML records or example snippets.
- Share which retiring model or SDK you hit in the "Which retiring model or API is missing?" thread.

Say hi below and let us know what stack or APIs you're using!
```

---

## 2. Roadmap (Category: Ideas or General)

**Title:** Roadmap & priorities for v0.2+

**Body:**

```markdown
Here is where `deadcall` is headed next (full details in [ROADMAP.md](https://github.com/Joaquincuevas/deadcall/blob/main/ROADMAP.md)):

- **Broader verified registry**: OpenAI, Anthropic, and Gemini retirement records backed by official provider deprecation pages ([#1](https://github.com/Joaquincuevas/deadcall/issues/1)–[#7](https://github.com/Joaquincuevas/deadcall/issues/7)).
- **Safer matching**: reducing false positives on short model IDs like `o3` ([#11](https://github.com/Joaquincuevas/deadcall/issues/11)), handling provider-prefixed IDs like `openai/gpt-4o` ([#12](https://github.com/Joaquincuevas/deadcall/issues/12)), and scanning `.ipynb` notebooks ([#14](https://github.com/Joaquincuevas/deadcall/issues/14)).
- **CI integrations**: machine-readable `--format json` and SARIF output for GitHub Code Scanning ([#13](https://github.com/Joaquincuevas/deadcall/issues/13)).

Which of these would help your team most? Comment below or upvote the linked issues.
```

---

## 3. Missing model request (Category: Ideas or Q&A)

**Title:** Which retiring model or API is missing from the registry?

**Body:**

```markdown
Every record in `registry/` is backed by an official provider deprecation or shutdown notice.

If you're tracking a retiring model or API that isn't covered yet, drop a comment with:
1. **Provider & model/API IDs** (including dated snapshots if applicable)
2. **Official shutdown date** (`YYYY-MM-DD`)
3. **Link to the official provider announcement or deprecations page**
4. **Known breaking changes** in the recommended replacement (e.g., rejected parameters like `temperature` or `max_tokens`)

You can also open a PR directly using the format in [docs/record-format.md](https://github.com/Joaquincuevas/deadcall/blob/main/docs/record-format.md).
```
