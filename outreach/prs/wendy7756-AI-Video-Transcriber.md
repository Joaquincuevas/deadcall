# PR for `wendy7756/AI-Video-Transcriber`

- **Target repo:** `https://github.com/wendy7756/AI-Video-Transcriber`
- **Base branch:** `main`
- **Patch file:** `wendy7756-AI-Video-Transcriber.patch`
- **PR title:** `fix: migrate default gpt-4o model to gpt-6-luna and handle reasoning params`

## Apply commands

```bash
gh repo fork wendy7756/AI-Video-Transcriber --clone
cd AI-Video-Transcriber
git checkout -b fix/migrate-gpt-4o-to-gpt-6-luna origin/main
git am /path/to/wendy7756-AI-Video-Transcriber.patch
git push -u origin fix/migrate-gpt-4o-to-gpt-6-luna
```

## PR body

```markdown
## Summary

OpenAI is shutting down `gpt-4o` (along with `gpt-4o-mini`, `gpt-4.1`, and `gpt-4.1-mini`) on **2027-01-14** and recommends migrating to `gpt-6-luna` ([OpenAI Deprecations](https://platform.openai.com/docs/deprecations)).

Because `gpt-6-luna` runs with `reasoning_effort: "medium"` by default, it rejects `max_tokens` and `temperature` on `chat.completions.create`, and reasoning tokens count against `max_completion_tokens` (risking empty responses). Per [OpenAI's GPT-6 Luna docs](https://platform.openai.com/docs/models/gpt-6-luna), `gpt-6-luna` supports `reasoning_effort="none"` in Chat Completions, which avoids hidden reasoning tokens consuming the output budget and keeps `temperature` supported, while other `gpt-6` models (such as `gpt-6.2-sol`) reject `"none"`.

## Changes

- `backend/summarizer.py`: update default `advanced_model` from `gpt-4o` to `gpt-6-luna`.
- `backend/translator.py`: update default `_translation_model` from `gpt-4o` to `gpt-6-luna`.
- `backend/llm_client.py`: in `complete_text`, send `max_completion_tokens`, `reasoning_effort="none"`, and `temperature` for `gpt-6-luna`; send `max_completion_tokens` without `temperature`/`reasoning_effort="none"` for other reasoning-default models (`o1`, `o3`, `o4`, `gpt-5`, other `gpt-6`); preserve `max_tokens` and `temperature` for all other models.
- `tests/test_empty_llm_content.py`: add unit tests covering the exact parameters sent for `gpt-6-luna` and `gpt-6.2-sol`.

## Testing

- `PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 pytest tests/test_empty_llm_content.py tests/test_model_config.py -v` (22 passed)

Found while running [deadcall](https://github.com/Joaquincuevas/deadcall), an open-source CLI I maintain for catching retiring API models.
```
