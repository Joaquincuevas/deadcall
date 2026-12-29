import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../src/cli.js';
import { loadRegistry } from '../src/registry.js';
import { isScannable, scanText } from '../src/scan.js';

const records = loadRegistry();
const count = (text, path) => scanText(text, path, records).length;

test('ignores look-alikes and prose', () => {
  assert.equal(count('m = "gpt-4o-mini-tts-custom"', 'a.py'), 0);
  assert.equal(count('# we used gpt-4o before', 'a.py'), 0);
  assert.equal(count('m = "my-gpt-4o"', 'a.py'), 0);
});

test('matches bare values only in config files', () => {
  assert.equal(count('MODEL=gpt-4o', '.env'), 1);
  assert.equal(count('model: gpt-4o # prod', 'c.yaml'), 1);
  assert.equal(count('x = gpt-4o', 'a.py'), 0);
});

function file(text) {
  const path = join(mkdtempSync(join(tmpdir(), 'dc-')), 'app.py');
  writeFileSync(path, text);
  return path;
}
const quiet = () => {};

test('fix rewrites a safe call and keeps the rest of the file', () => {
  const path = file('model = "gpt-4o"; fallback_model = "gpt-4o"\r\nkeep = 1\r\n');
  assert.equal(run(['fix', path], quiet), 0);
  assert.equal(readFileSync(path, 'utf8'), 'model = "gpt-6-luna"; fallback_model = "gpt-6-luna"\r\nkeep = 1\r\n');
});

test('fix leaves a file alone when a parameter would break', () => {
  const text = 'create(model="claude-sonnet-4-5", temperature=0.2)\n';
  const path = file(text);
  assert.equal(run(['fix', path], quiet), 1);
  assert.equal(readFileSync(path, 'utf8'), text);
});

test('--fail-within controls the exit code', () => {
  const path = file('model = "gpt-4o"\n');
  assert.equal(run([path, '--today', '2026-12-01', '--fail-within', '10'], quiet), 0);
  assert.equal(run([path, '--today', '2027-01-10', '--fail-within', '10'], quiet), 1);
});

test('DC-2027-0001 blocks parameters rejected by gpt-6-luna', () => {
  for (const snippet of [
    'create(model="gpt-4o", temperature=0.7)\n',
    'create(model="gpt-4o", top_p=0.9)\n',
    'create(model="gpt-4o", logprobs=True)\n',
    'create(model="gpt-4o", max_tokens=256)\n',
    '{"model": "gpt-4o", "tools": []}\n',
    'task = {"effort": "none"}\ncreate(model="gpt-4o", temperature=0.7)\n',
  ]) {
    const path = file(snippet);
    assert.equal(run(['fix', path], quiet), 1, snippet);
    assert.equal(readFileSync(path, 'utf8'), snippet, snippet);
  }
  const safe = file('create(model="gpt-4o", reasoning_effort="none", temperature=0.7)\n');
  assert.equal(run(['fix', safe], quiet), 0);
  assert.equal(
    readFileSync(safe, 'utf8'),
    'create(model="gpt-6-luna", reasoning_effort="none", temperature=0.7)\n',
  );
  const responsesTools = file('client.responses.create({"model": "gpt-4o", "tools": []})\n');
  assert.equal(run(['fix', responsesTools], quiet), 0);
  assert.equal(
    readFileSync(responsesTools, 'utf8'),
    'client.responses.create({"model": "gpt-6-luna", "tools": []})\n',
  );
});

test('DC-2026-0001 blocks parameters rejected by gpt-6.2-sol', () => {
  for (const snippet of [
    'create(model="gpt-5", reasoning_effort="none")\n',
    'create(model="gpt-5", reasoning_effort="minimal")\n',
    'create(model="gpt-5", temperature=0.5)\n',
    'create(model="o3", top_p=0.9)\n',
    'create(model="gpt-5", logprobs=True)\n',
    'create(model="gpt-5", max_tokens=512)\n',
    'chat.completions.create(model="gpt-5", tools=[])\n',
    'params["tools"] = []\nchat.completions.create(model="gpt-5", **params)\n',
  ]) {
    const path = file(snippet);
    assert.equal(run(['fix', path], quiet), 1, snippet);
    assert.equal(readFileSync(path, 'utf8'), snippet, snippet);
  }
  const responsesTools = file('client.responses.create(model="gpt-5", tools=[])\n');
  assert.equal(run(['fix', responsesTools], quiet), 0);
  assert.equal(
    readFileSync(responsesTools, 'utf8'),
    'client.responses.create(model="gpt-6.2-sol", tools=[])\n',
  );
});

test('rejects empty --fail-within and non-ISO --today', () => {
  const path = file('model = "gpt-4o"\n');
  assert.equal(run([path, '--fail-within', ''], quiet), 2);
  assert.equal(run([path, '--fail-within', '   '], quiet), 2);
  assert.equal(run([path, '--today', '2026-1-1'], quiet), 2);
  assert.equal(run([path, '--today', '2026-02-30'], quiet), 2);
});

test('skips full-line comments and handles uppercase extensions', () => {
  assert.equal(count('# model = "gpt-4o"', 'a.py'), 0);
  assert.equal(count('// model: "gpt-4o"', 'a.ts'), 0);
  assert.equal(count('# MODEL=gpt-4o', '.env'), 0);
  assert.equal(count('; model = gpt-4o', 'a.ini'), 0);
  assert.equal(count('models:\n  - gpt-4o\n', 'config.YAML'), 0);
  assert.equal(count('model = gpt-4o ; prod', 'settings.ini'), 1);
  assert.equal(count('MODEL=gpt-4o;preview', '.env'), 0);
  assert.equal(count('models:\n  - gpt-4o#preview\n', 'config.yaml'), 0);
  assert.equal(isScannable('APP.PY'), true);
  assert.equal(isScannable('config.YAML'), true);
});
