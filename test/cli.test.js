import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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

test('short model IDs need context at each occurrence', () => {
  const unrelated = 'assert seen == ["o0", "o1", "o2", "o3", "o4"]\nlabel = "o3"\n';
  const call = 'client.responses.create(model="o3", input="hello")\n';
  const findings = scanText(unrelated + call, 'app.py', records);
  assert.deepEqual(findings.map((f) => [f.line, f.confidence]), [[3, 'high']]);
  const path = file(unrelated + call);
  assert.equal(run(['fix', path], quiet), 0);
  assert.equal(readFileSync(path, 'utf8'), unrelated + call.replace('"o3"', '"gpt-6.2-sol"'));
});

test('short IDs still match model settings and constants passed to calls', () => {
  const env = 'PROVIDER=openai\nCELL=o3\nMODEL=o3\n';
  const path = join(mkdtempSync(join(tmpdir(), 'dc-')), '.env');
  writeFileSync(path, env);
  assert.deepEqual(scanText(env, path, records).map((f) => f.line), [3]);
  assert.equal(run(['fix', path], quiet), 0);
  assert.equal(readFileSync(path, 'utf8'), 'PROVIDER=openai\nCELL=o3\nMODEL=gpt-6.2-sol\n');
  assert.equal(count('DEFAULT = "o3"\ncreate(model=DEFAULT)', 'app.py'), 1);
});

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

test('--format json prints findings with all fields and keeps exit codes', () => {
  const path = file('model = "gpt-4o"\n');
  const lines = [];
  assert.equal(run(['check', path, '--format', 'json', '--today', '2026-12-01', '--fail-within', '10'], (s) => lines.push(s)), 0);
  const findings = JSON.parse(lines.join('\n'));
  assert.equal(findings.length, 1);
  assert.deepEqual(Object.keys(findings[0]).sort(), ['blockers','column','confidence','daysUntil','id','line','model','path','provider','replacement','shutdown','source'].sort());
  assert.equal(findings[0].id, 'DC-2027-0001');
  assert.equal(findings[0].model, 'gpt-4o');
  assert.equal(findings[0].line, 1);
  assert.ok(findings[0].column >= 1);
  assert.equal(run(['check', path, '--format', 'json', '--today', '2027-01-10', '--fail-within', '10'], quiet), 1);
});

test('--format sarif emits SARIF 2.1.0 with location, rule and help URI', () => {
  const path = file('model = "gpt-4o"\n');
  const lines = [];
  assert.equal(run(['check', path, '--format', 'sarif', '--today', '2026-12-01'], (s) => lines.push(s)), 1);
  const sarif = JSON.parse(lines.join('\n'));
  assert.equal(sarif.version, '2.1.0');
  const run0 = sarif.runs[0];
  assert.equal(run0.results.length, 1);
  assert.equal(run0.results[0].ruleId, 'DC-2027-0001');
  const loc = run0.results[0].locations[0].physicalLocation;
  assert.equal(loc.artifactLocation.uri, path);
  assert.equal(loc.region.startLine, 1);
  assert.ok(loc.region.startColumn >= 1);
  assert.match(run0.tool.driver.rules[0].helpUri, /^https:/);
});

test('--format sarif percent-encodes each path segment', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dc-'));
  mkdirSync(join(dir, 'my src'));
  writeFileSync(join(dir, 'my src', 'a b.py'), 'model = "gpt-4o"\n');
  const lines = [];
  run(['check', dir, '--format', 'sarif', '--today', '2026-12-01'], (s) => lines.push(s));
  const { uri } = JSON.parse(lines.join('\n')).runs[0].results[0].locations[0].physicalLocation.artifactLocation;
  assert.ok(uri.endsWith('/my%20src/a%20b.py'), uri);
});

test('invalid --format exits 2 with usage; empty results stay machine-readable', () => {
  const path = file('model = "gpt-4o"\n');
  const lines = [];
  assert.equal(run(['check', path, '--format', 'yaml'], (s) => lines.push(s)), 2);
  assert.match(lines.join('\n'), /--format/);
  const clean = file('model = "gpt-6-luna"\n');
  const out = [];
  assert.equal(run(['check', clean, '--format', 'json'], (s) => out.push(s)), 0);
  assert.deepEqual(JSON.parse(out.join('\n')), []);
});

test('mentions are labelled in JSON and SARIF and never fail the check', () => {
  const path = file('m = "gpt-4o"\n');
  const json = [];
  assert.equal(run(['check', path, '--format', 'json', '--today', '2027-01-20'], (s) => json.push(s)), 0);
  assert.equal(JSON.parse(json.join('\n'))[0].confidence, 'low');
  const sarif = [];
  assert.equal(run(['check', path, '--format', 'sarif'], (s) => sarif.push(s)), 0);
  assert.equal(JSON.parse(sarif.join('\n')).runs[0].results[0].level, 'note');
});
