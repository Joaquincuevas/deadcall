import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { loadRegistry } from '../src/registry.js';
import { scanPath, scanText } from '../src/scan.js';

const records = loadRegistry();
const count = (text, path) => scanText(text, path, records).length;

test('reports defaults, constants and arguments that reach a call', () => {
  for (const [text, path] of [
    ['"default_model": os.environ.get("OPENAI_MODEL", "gpt-4.1-mini"),', 'a.py'],
    ['D: dict[str, str] = {\n    "openai": "gpt-4.1-mini",\n}', 'a.py'],
    ['P = {"openai": {"model": "whisper-1", "k": 1}}', 'a.py'],
    ['MODEL = "gpt-4o"', 'a.py'],
    ['def f(model: str = "gpt-4o"): pass', 'a.py'],
    ['f(client, "gpt-4o")', 'a.py'],
    ['f(\n    "gpt-4o",\n    x,\n)', 'a.py'],
    ['const m = process.env.MODEL || "gpt-4o";', 'a.ts'],
    ['const m = fast ? "gpt-4o" : other;', 'a.ts'],
    ['create({ model: "gpt-4o", messages: [] })', 'a.ts'],
    ['const re = /["\']/;\ncreate({ model: "gpt-4o" })', 'a.js'],
    ['run: curl -d \'{"model":"gpt-4o"}\'', 'ci.yml'],
  ]) assert.equal(count(text, path), 1, text);
});

test('ignores lists, lookup tables, comparisons, comments and docstrings', () => {
  for (const [text, path] of [
    ['MODELS = [\n  "gpt-4o",\n  "o3",\n];', 'a.ts'],
    ['const CUTOFF = {\n  "gpt-4o": "2023-10",\n};', 'a.ts'],
    ['MARKERS = ("o3", "gpt-5")', 'a.py'],
    ['for f in ("o3", "gpt-5"):\n    pass', 'a.py'],
    ['ok = {"gpt-4o", "o3"}', 'a.py'],
    ['if base.startswith("gpt-5"):', 'a.py'],
    ['if (model === "gpt-4o") {}', 'a.ts'],
    ['{"models": ["gpt-4o"]}', 'a.json'],
    ['x = 1  # was "gpt-4o"', 'a.py'],
    ['def f():\n    """\n    f(model="gpt-4o")\n    """', 'a.py'],
    ['/*\n create({ model: "gpt-4o" })\n*/', 'a.ts'],
    ['models:\n  - "gpt-4o"\n  - o3\n', 'c.yaml'],
  ]) assert.equal(count(text, path), 0, text);
});

test('skips tests and price catalogs inside a scanned folder', () => {
  const root = mkdtempSync(join(tmpdir(), 'dc-'));
  const put = (name, text) => {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  };
  for (const name of ['tests/a.py', 'pkg/test_a.py', 'a.spec.ts', '__tests__/a.js', 'p/fixtures.json']) put(name, 'm = "gpt-4o"\n');
  put('shared/provider-catalog/2026.yaml', 'model: gpt-4o\n');
  assert.equal(scanPath(root, records).length, 0);
  assert.equal(scanPath(join(root, 'tests/a.py'), records).length, 1);
  put('app.py', 'm = "gpt-4o"\n');
  assert.equal(scanPath(root, records).length, 1);
});
