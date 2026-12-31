# Record format

| Field | Meaning |
| --- | --- |
| `id` | `DC-<shutdown year>-<number>`, never reused |
| `provider` | Folder name under `registry/` |
| `shutdown` | Date requests start failing, `YYYY-MM-DD` |
| `source` | Official page that states the date |
| `verified` | Day someone last checked the source |
| `replacement` | Model ID to write, or `null` for a manual migration |
| `match.models` | Exact IDs to detect |
| `match.requireContext` | Optional subset of `match.models` for ambiguous IDs. For example, `[o3]` reports `MODEL=o3` and `create(model="o3")` but skips `label = "o3"` even in the same file. Other IDs still produce low-confidence warnings without call evidence. |
| `blockers` | Optional. `pattern` (regex) that stops the automatic fix, `message`, and `unless` (regex that lifts it) |
| `test.before` / `test.after` | Code snippet (scanned as Python, so quote model IDs) that must be detected, and its expected output; when `replacement` is `null`, set `test.after` equal to `test.before` |
