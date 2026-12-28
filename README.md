# deadcall

**Find and fix the API calls that are about to die.**

Providers retire models and endpoints on a fixed date. deadcall is a command and
an open registry: each retirement gets a public ID, a detection rule, a fix when
one is safe, and a test that proves it. No API key, and your code never leaves
your machine.

## Try it

```bash
git clone https://github.com/Joaquincuevas/deadcall
cd deadcall && npm install
node bin/deadcall.js check ../your-project
```

```text
✗ DC-2027-0001  gpt-4o shuts down in 17 days (2027-01-14)
  src/chat.py:42 → gpt-6-luna
  https://developers.openai.com/api/docs/deprecations
```

`fix` rewrites the model ID. It leaves a file untouched when it also uses a
parameter the replacement may reject, and tells you why.

```bash
node bin/deadcall.js fix ../your-project
```

A new model can behave differently. Always review the diff and run your tests.

## GitHub Action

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

- Matches exact model IDs in quoted strings, plus bare values in config files.
- Does not follow IDs built at runtime.
- Parameter checks look at the whole file, so they can warn too often.
- Dates apply to each provider's own API, not to Bedrock, Vertex or Azure.

## Contributing

Adding a retirement is one YAML file, a great first pull request. See
[CONTRIBUTING.md](CONTRIBUTING.md) and the [roadmap](ROADMAP.md).

## License

[MIT](LICENSE)
