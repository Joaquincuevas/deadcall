import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const action = parse(readFileSync(join(ROOT, 'action.yml'), 'utf8'));

test('action.yml omits --fail-within when fail-within input is empty', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dc-action-'));
  writeFileSync(join(dir, 'app.py'), 'model = "whisper-1"\n');
  const step = action.runs.steps[1].run;

  let status = 0;
  try {
    execFileSync('bash', ['-e', '-c', step], {
      env: {
        ...process.env,
        GITHUB_ACTION_PATH: ROOT,
        SCAN_PATH: dir,
        FAIL_WITHIN: '',
      },
      stdio: 'pipe',
    });
  } catch (e) {
    status = e.status;
  }
  assert.equal(status, 1);
});
