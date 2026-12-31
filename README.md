<h1 align="center"><img src="docs/logo.svg" alt="deadcall" width="480"></h1>

**Find and fix API calls before their shutdown date breaks production.**

[![CI](https://github.com/Joaquincuevas/deadcall/actions/workflows/ci.yml/badge.svg)](https://github.com/Joaquincuevas/deadcall/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >=20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)
[![Good first issues](https://img.shields.io/github/issues/Joaquincuevas/deadcall/good%20first%20issue?label=good%20first%20issues&color=7057ff)](https://github.com/Joaquincuevas/deadcall/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)

API providers retire models on fixed dates (for example, OpenAI shuts down `gpt-4o` and `gpt-4.1` on **2027-01-14**, and Anthropic retires `claude-opus-4-5` on **2027-01-22**). Model names hide in code, `.env` files, and YAML configs until requests start failing with 404 or 400 errors.

`deadcall` is a local CLI, a GitHub Action, and an open YAML registry. Each retirement has a public ID, a verified official source, a safe rewrite when one exists, and parameter blockers so `fix` refuses to rewrite calls that would return HTTP 400 on the replacement model. No API key required; your code never leaves your machine.

![deadcall fix terminal output](docs/demo.svg)

## Run it in one line

Requires Node 20+. In Windows PowerShell, use `npx.cmd` if running scripts is disabled.

```bash
npx deadcall check .
```

To rewrite calls that are safe to migrate automatically (leaving any file with incompatible parameters untouched and explaining why):

```bash
npx deadcall fix .
```

A replacement model can still behave differently. Always review the diff and run your tests.

For CI and scripting, `deadcall check --format json` prints findings as JSON and `--format sarif` emits SARIF 2.1.0 for GitHub Code Scanning. Exit codes (including `--fail-within`) are unchanged across formats. Each finding carries `confidence`: `high` for calls, `low` for possible mentions (SARIF level `note`), which do not change the exit code.

## GitHub Action

Fail CI when a codebase calls a model shutting down within 30 days (set `fail-within: ''` to fail on any scheduled shutdown):

```yaml
- uses: actions/checkout@v4
- uses: Joaquincuevas/deadcall@main
  with:
    fail-within: 30
```

## Registry

| ID | Provider | Shutdown | Covers | Fix |
| --- | --- | --- | --- | --- |
| DC-2026-0001 | OpenAI | 2026-12-11 | `gpt-5`, `o3` | `gpt-6.2-sol` |
| DC-2026-0002 | Anthropic | 2026-11-30 | `claude-sonnet-4-5` | `claude-sonnet-5-6` |
| DC-2027-0001 | OpenAI | 2027-01-14 | `gpt-4o`, `gpt-4.1` | `gpt-6-luna` |
| DC-2027-0002 | OpenAI | 2027-02-26 | `whisper-1` and transcribe models | manual |
| DC-2027-0003 | Anthropic | 2027-01-22 | `claude-opus-4-5` | `claude-opus-5-6` |

## Limits

- Matches exact model IDs in quoted strings, plus bare values in config files (`.env`, `.yml`, `.yaml`, `.toml`, `.ini`).
- Reports names the code can actually send. Comments, docstrings, lists, lookup tables, name comparisons, price catalogs and test files are skipped; pass a test file directly to scan it.
- A call needs evidence: the name is assigned to something like `model`, or passed to a known SDK call. Anything else, including docs, examples and migrations, is listed as a possible mention that `fix` never rewrites and that does not fail the check.
- Does not follow model IDs built dynamically at runtime.
- Parameter blockers inspect the whole file, so they can warn conservatively when a file mixes endpoints or configs.
- Shutdown dates apply to each provider's own API, not to Bedrock, Vertex, or Azure.

## Contributing

Adding a retirement is **one YAML file** and takes about 10 minutes — no JavaScript experience needed.

1. Pick an open [`good first issue`](https://github.com/Joaquincuevas/deadcall/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [`help wanted`](https://github.com/Joaquincuevas/deadcall/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) issue and comment so two people do not duplicate work.
2. Follow [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/record-format.md](docs/record-format.md).
3. Run `npm test` and open a pull request.

See [ROADMAP.md](ROADMAP.md) for what comes next.

If `deadcall` helped you catch a retiring model before it broke production, consider starring the repository so others can find it.

## Contributors

Thank you to everyone who has had a pull request merged:

- [sarthakshetty94](https://github.com/sarthakshetty94): JSON and SARIF output ([#29](https://github.com/Joaquincuevas/deadcall/pull/29))
- [saswopnil](https://github.com/saswopnil): context check for short model IDs like `o3` ([#50](https://github.com/Joaquincuevas/deadcall/pull/50))

## License

[MIT](LICENSE)
