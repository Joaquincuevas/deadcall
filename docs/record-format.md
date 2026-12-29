# Record format

| Field | Meaning |
| --- | --- |
| `id` | `DC-<shutdown year>-<number>`, never reused |
| `provider` | Folder name under `registry/` |
| `shutdown` | Date requests start failing, `YYYY-MM-DD` |
| `source` | Official page that states the date |
| `verified` | Day someone last checked the source |
| `replacement` | Model ID to write, or `null` for a manual migration |
| `notes` | Optional. Short migration note shown when extra context helps (e.g., when `replacement` is `null`) |
| `match.models` | Exact IDs to detect |
| `blockers` | Optional. `pattern` (regex) that stops the automatic fix, `message`, and `unless` (regex that lifts it) |
| `test.before` / `test.after` | Code snippet (scanned as Python, so quote model IDs) that must be detected, and its expected output; when `replacement` is `null`, set `test.after` equal to `test.before` |
