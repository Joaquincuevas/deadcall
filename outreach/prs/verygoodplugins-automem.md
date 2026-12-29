# PR for `verygoodplugins/automem`

- **Target repo:** `https://github.com/verygoodplugins/automem`
- **Base branch:** `develop` (per `AGENTS.md`)
- **Patch file:** `verygoodplugins-automem.patch`
- **PR title:** `fix(config): migrate default gpt-4o-mini model to gpt-6-luna`

## Apply commands

```bash
gh repo fork verygoodplugins/automem --clone
cd automem
git checkout -b fix/migrate-gpt-4o-mini-to-gpt-6-luna origin/develop
git am /path/to/verygoodplugins-automem.patch
git push -u origin fix/migrate-gpt-4o-mini-to-gpt-6-luna
```

## PR body

```markdown
## Summary

OpenAI is shutting down `gpt-4o-mini` (along with `gpt-4o`, `gpt-4.1`, and `gpt-4.1-mini`) on **2027-01-14** and recommends migrating to `gpt-6-luna` ([OpenAI Deprecations](https://platform.openai.com/docs/deprecations)).

Under default reasoning effort (`medium`), `gpt-6-luna` rejects `max_tokens` and sampling parameters such as `temperature`, and reasoning tokens count against small `max_completion_tokens` budgets (50 in classification, 150 in summarization, 500 in identity synthesis), which can cause empty responses. Per [OpenAI's GPT-6 Luna docs](https://platform.openai.com/docs/models/gpt-6-luna) and [Reasoning guide](https://platform.openai.com/docs/guides/reasoning), `gpt-6-luna` supports `reasoning_effort="none"` in Chat Completions (recommended for fast classification/summarization, disables reasoning tokens, and keeps `temperature` supported), whereas other `gpt-6` models such as `gpt-6.2-sol` reject `"none"`.

This PR updates the default model configuration and handles `gpt-6-luna` vs other reasoning models safely across classification, summarization, and identity synthesis:

- `automem/config.py`: update default `CLASSIFICATION_MODEL` and `IDENTITY_SYNTHESIS_MODEL` fallback from `gpt-4o-mini` to `gpt-6-luna`.
- `automem/classification/memory_classifier.py`: add `"gpt-6"` to `MAX_COMPLETION_PREFIXES` and set `reasoning_effort="none"` for `gpt-6-luna` so reasoning tokens do not exhaust `max_completion_tokens=50`.
- `automem/utils/text.py`: set `max_completion_tokens`, `reasoning_effort="none"`, and `temperature=0.3` for `gpt-6-luna` in `summarize_content`, while keeping `max_completion_tokens` without `temperature`/`reasoning_effort="none"` for other `o`/`gpt-5`/`gpt-6` models.
- `automem/consolidation/identity_synthesis.py`: set `reasoning_effort="none"` and `temperature=0.3` for `gpt-6-luna` in `synthesize_identity` (with `TypeError` fallback omitting `reasoning_effort` for older clients), and omit `temperature` for other reasoning models.
- `tests/test_content_size.py`: add unit tests verifying the exact kwargs sent to `chat.completions.create` for `gpt-6-luna` and `gpt-6.2-sol`.

## Test plan

- `PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 pytest tests/test_identity_config.py tests/test_content_size.py tests/test_classification_stats.py -v` (28 passed)
- `flake8 automem/config.py automem/classification/memory_classifier.py automem/utils/text.py automem/consolidation/identity_synthesis.py tests/test_content_size.py` (clean)
- `black --check --line-length 100 automem/config.py automem/classification/memory_classifier.py automem/utils/text.py automem/consolidation/identity_synthesis.py tests/test_content_size.py` (clean)

Found while running [deadcall](https://github.com/Joaquincuevas/deadcall), an open-source CLI I maintain for catching retiring API models.
```
