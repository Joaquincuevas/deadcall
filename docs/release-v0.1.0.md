# Release v0.1.0

First public release of **deadcall**: find and fix API calls before their shutdown date breaks production.

## Highlights

- **CLI (`check` and `fix`)**: scans JS, TS, Python, JSON, `.env`, YAML, TOML, and INI files locally with no API key and no network calls.
- **Safe rewrites with parameter blockers**: `deadcall fix` rewrites safe model IDs and skips files that use parameters the replacement model rejects (for example, `temperature`, `top_p`, `logprobs`, `max_tokens`, `budget_tokens`, or `reasoning_effort: "none"`/`"minimal"`).
- **GitHub Action**: fail CI when a repo calls a model shutting down within `fail-within` days (or set `fail-within: ''` to fail on any scheduled shutdown).
- **5 verified retirement records**:
  - `DC-2026-0001` — OpenAI `gpt-5`, `o3` (shutdown `2026-12-11` -> `gpt-6.2-sol`)
  - `DC-2026-0002` — Anthropic `claude-sonnet-4-5` (shutdown `2026-11-30` -> `claude-sonnet-5-6`)
  - `DC-2027-0001` — OpenAI `gpt-4o`, `gpt-4.1` (shutdown `2027-01-14` -> `gpt-6-luna`)
  - `DC-2027-0002` — OpenAI `whisper-1` and transcribe models (shutdown `2027-02-26` -> manual)
  - `DC-2027-0003` — Anthropic `claude-opus-4-5` (shutdown `2027-01-22` -> `claude-opus-5-6`)

## Usage

Requires Node 20+.

```bash
git clone --depth 1 https://github.com/Joaquincuevas/deadcall /tmp/deadcall && npm --prefix /tmp/deadcall install --omit=dev --silent && node /tmp/deadcall/bin/deadcall.js check .
```

GitHub Action (pin to `@v0.1.0` once this release is tagged):

```yaml
- uses: actions/checkout@v4
- uses: Joaquincuevas/deadcall@v0.1.0
  with:
    fail-within: 30
```

## Contributing

Open `good first issue` records are ready for OpenAI, Anthropic, and Gemini retirements, plus Python and TypeScript examples. See [CONTRIBUTING.md](../CONTRIBUTING.md).
