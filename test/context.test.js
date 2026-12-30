import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { run } from '../src/cli.js';
import { loadRegistry } from '../src/registry.js';
import { scanPath, scanText } from '../src/scan.js';

const records = loadRegistry();
const count = (text, path) => scanText(text, path, records).length;
const calls = (text, path) => scanText(text, path, records).filter((f) => f.confidence === 'high').length;

test('reports defaults, constants and arguments that reach a call', () => {
  for (const [text, path] of [
    ['"default_model": os.environ.get("OPENAI_MODEL", "gpt-4.1-mini"),', 'a.py'],
    ['MODEL_DEFAULTS: dict[str, str] = {\n    "openai": "gpt-4.1-mini",\n}', 'a.py'],
    ['P = {"openai": {"model": "whisper-1", "k": 1}}', 'a.py'],
    ['MODEL = "gpt-4o"', 'a.py'],
    ['def f(model: str = "gpt-4o"): pass', 'a.py'],
    ['llm = openai("gpt-4o")', 'a.ts'],
    ['llm = init_chat_model(\n    "gpt-4o",\n)', 'a.py'],
    ['m = os.getenv("OPENAI_MODEL") or "gpt-4o"', 'a.py'],
    ['model: str = Field(default="gpt-4o")', 'a.py'],
    ['p.add_argument("--model", default="gpt-4o")', 'a.py'],
    ['DEFAULT = "gpt-4o"\ncreate(model=DEFAULT)', 'a.py'],
    ['MODEL=gpt-4o', '.env'],
    ['const m = process.env.MODEL || "gpt-4o";', 'a.ts'],
    ['const model = fast ? "gpt-4o" : other;', 'a.ts'],
    ['create({ model: "gpt-4o", messages: [] })', 'a.ts'],
    ['const re = /["\']/;\ncreate({ model: "gpt-4o" })', 'a.js'],
    ['run: curl -d \'{"model":"gpt-4o"}\'', 'ci.yml'],
  ]) assert.equal(calls(text, path), 1, text);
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

test('only warns when nothing shows the name reaching a call', () => {
  for (const [text, path] of [
    ['rename("github", "gpt-4o", fn)', 'a.ts'],
    ['db.run(`UPDATE models SET model_id = \'gpt-4o\'`)', 'a.ts'],
    ['log("`model` is required (use \'whisper-1\')")', 'a.ts'],
    ['scores = [{ namePattern: "gpt-4o" }]', 'a.ts'],
    ['A = [{ id: "claude-opus-4-5", label: "Opus" }]', 'a.ts'],
    ['m = "gpt-4o"', 'a.py'],
  ]) {
    assert.equal(count(text, path), 1, text);
    assert.equal(calls(text, path), 0, text);
  }
});

test('example configs and migrations are warnings that fix never rewrites', () => {
  const root = mkdtempSync(join(tmpdir(), 'dc-'));
  mkdirSync(join(root, 'migrations'));
  writeFileSync(join(root, 'config.example.toml'), 'model = "gpt-4o"\n');
  writeFileSync(join(root, 'migrations/1.ts'), 'const model = "gpt-4o";\n');
  const findings = scanPath(root, records);
  assert.equal(findings.length, 2);
  assert.ok(findings.every((f) => f.confidence === 'low'));
  assert.equal(run(['fix', root], () => {}), 0);
  assert.equal(readFileSync(join(root, 'config.example.toml'), 'utf8'), 'model = "gpt-4o"\n');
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
