# Contributing

Thanks for helping. First-time contributors are welcome.

## Setup

Node 20 or newer.

```bash
npm install
npm test
```

## Add a retirement

1. Create `registry/<provider>/DC-<shutdown year>-<next number>.yml`. Follow
   [docs/record-format.md](docs/record-format.md).
2. `source` must be the provider's **official** page. Open it and copy the date
   and model IDs from it. Set `verified` to the day you checked.
3. Set `replacement: null` if there is no one-to-one replacement.
4. Check what else breaks besides the name, and add it as a `blockers` entry
   with a link to the official guide in your pull request.
5. Add the row to the table in the README and run `npm test`.

## Rules

- One record or one fix per pull request.
- Every change to detection or fixing needs a test that fails before it.
- Fixes are proposed as pull requests and reviewed by a person, never merged automatically.
- Comment on an issue before you start, so two people don't do the same work.
