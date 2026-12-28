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
  const path = file('a = "gpt-4o"; b = "gpt-4o"\r\nkeep = 1\r\n');
  assert.equal(run(['fix', path], quiet), 0);
  assert.equal(readFileSync(path, 'utf8'), 'a = "gpt-6-luna"; b = "gpt-6-luna"\r\nkeep = 1\r\n');
});

test('fix leaves a file alone when a parameter would break', () => {
  const text = 'create(model="claude-sonnet-4-5", temperature=0.2)\n';
  const path = file(text);
  assert.equal(run(['fix', path], quiet), 1);
  assert.equal(readFileSync(path, 'utf8'), text);
});

test('--fail-within controls the exit code', () => {
  const path = file('m = "gpt-4o"\n');
  assert.equal(run([path, '--today', '2026-12-01', '--fail-within', '10'], quiet), 0);
  assert.equal(run([path, '--today', '2027-01-10', '--fail-within', '10'], quiet), 1);
});

test('skips full-line comments and handles uppercase extensions and YAML lists', () => {
  assert.equal(count('# model = "gpt-4o"', 'a.py'), 0);
  assert.equal(count('// model: "gpt-4o"', 'a.ts'), 0);
  assert.equal(count('# MODEL=gpt-4o', '.env'), 0);
  assert.equal(count('; model = gpt-4o', 'a.ini'), 0);
  assert.equal(count('models:\n  - gpt-4o\n', 'config.YAML'), 1);
  assert.equal(count('model = gpt-4o ; prod', 'settings.ini'), 1);
  assert.equal(count('MODEL=gpt-4o;preview', '.env'), 0);
  assert.equal(count('models:\n  - gpt-4o#preview\n', 'config.yaml'), 0);
  assert.equal(isScannable('APP.PY'), true);
  assert.equal(isScannable('config.YAML'), true);
});
