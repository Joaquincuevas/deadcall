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
| `blockers` | Optional. `pattern` (regex) that stops the automatic fix, `message`, and `unless` (regex that lifts it) |
| `test.before` / `test.after` | Code that must be detected, and its expected output |
