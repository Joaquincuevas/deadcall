import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRegistry } from '../src/registry.js';
import { scanText } from '../src/scan.js';
import { fixText } from '../src/fix.js';

const records = loadRegistry();

test('ids and model ids are unique', () => {
  for (const list of [records.map((r) => r.id), records.flatMap((r) => r.match.models)]) {
    assert.equal(new Set(list).size, list.length);
  }
});

for (const r of records) {
  test(`${r.id}: format, detection and fix`, () => {
    assert.match(r.id, /^DC-\d{4}-\d{4}$/);
    assert.match(r.source, /^https:\/\//);
    for (const date of [r.shutdown, r.verified]) assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    for (const b of r.blockers ?? []) assert.ok(b.message && new RegExp(b.pattern));

    const findings = scanText(r.test.before, 'app.py', records);
    assert.equal(findings[0]?.record.id, r.id);
    assert.equal(fixText(r.test.before, findings), r.test.after);
    const contextual = r.match.requireContext ?? [];
    assert.ok(Array.isArray(contextual) && contextual.every((id) => r.match.models.includes(id)));
    for (const model of r.match.models) {
      assert.equal(scanText(`model = "${model}"`, 'app.py', records).length, 1, model);
      assert.equal(scanText(`m = "${model}"`, 'app.py', records).length, contextual.includes(model) ? 0 : 1, model);
    }
  });
}
