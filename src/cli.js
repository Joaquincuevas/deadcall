import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { loadRegistry } from './registry.js';
import { scanPath } from './scan.js';
import { fixText, isFixable } from './fix.js';

const HELP = `deadcall: find and fix the API calls that are about to die.

Usage:
  deadcall [check] [path]   list calls with a shutdown date
  deadcall fix [path]       rewrite the ones that are safe to rewrite

Options:
  --fail-within <days>   check: exit 1 only for shutdowns this close or past (default: any)
  --format <format>      check: text (default), json, or sarif
  --today <YYYY-MM-DD>   override today's date
  -h, --help
`;

const isIsoDate = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export const daysUntil = (date, today) => Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);

function describe(days) {
  if (days < 0) return `shut down ${-days} days ago`;
  return days === 0 ? 'shuts down today' : `shuts down in ${days} days`;
}

export function toJson(findings, today) {
  return findings.map((f) => ({
    id: f.record.id,
    provider: f.record.provider,
    model: f.model,
    replacement: f.record.replacement ?? null,
    shutdown: String(f.record.shutdown).slice(0, 10),
    daysUntil: daysUntil(f.record.shutdown, today),
    path: f.path,
    line: f.line,
    column: f.column,
    confidence: f.confidence,
    blockers: f.blockers.map((b) => b.message),
    source: f.record.source,
  }));
}

export function toSarif(findings, today) {
  const rules = [...new Map(findings.map((f) => [f.record.id, f.record])).values()].map((r) => ({
    id: r.id,
    name: r.id,
    shortDescription: { text: `${r.provider} model shutdown on ${String(r.shutdown).slice(0, 10)}` },
    fullDescription: { text: `Replace the retired model${r.replacement ? ` with ${r.replacement}` : ''} before ${String(r.shutdown).slice(0, 10)}.` },
    helpUri: r.source,
  }));
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: 'deadcall', informationUri: 'https://github.com/Joaquincuevas/deadcall', rules } },
      results: toJson(findings, today).map((f) => ({
        ruleId: f.id,
        level: f.confidence === 'high' ? 'warning' : 'note',
        message: { text: `${f.model} ${describe(f.daysUntil)} (${f.shutdown})${f.replacement ? `; replacement: ${f.replacement}` : '; no automatic replacement'}` },
        locations: [{ physicalLocation: { artifactLocation: { uri: f.path.split(/[\\/]/).map(encodeURIComponent).join('/') }, region: { startLine: f.line, startColumn: f.column } } }],
      })),
    }],
  };
}

export function run(argv, out = console.log) {
  let values, positionals;
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        'fail-within': { type: 'string' },
        format: { type: 'string' },
        today: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    }));
  } catch (e) {
    out(e.message);
    return 2;
  }
  if (values.help) return out(HELP), 0;

  const command = ['check', 'fix'].includes(positionals[0]) ? positionals.shift() : 'check';
  const today = values.today ?? new Date().toISOString().slice(0, 10);
  const rawWithin = values['fail-within'];
  const within = rawWithin === undefined ? Infinity : rawWithin.trim() === '' ? NaN : Number(rawWithin);
  const format = values.format ?? 'text';
  if (!isIsoDate(today) || Number.isNaN(within) || positionals.length > 1 || !['text', 'json', 'sarif'].includes(format) || (command === 'fix' && format !== 'text')) {
    return out(HELP), 2;
  }

  let findings;
  try {
    findings = scanPath(positionals[0] ?? '.', loadRegistry());
  } catch (e) {
    out(e.message);
    return 2;
  }
  const calls = findings.filter((f) => f.confidence === 'high');
  const mentions = findings.filter((f) => f.confidence === 'low');
  if (format !== 'text') {
    const report = format === 'json' ? toJson : toSarif;
    out(JSON.stringify(report(findings, today), null, 2));
    return calls.some((f) => daysUntil(f.record.shutdown, today) <= within) ? 1 : 0;
  }
  if (calls.length === 0) out('No dying calls found.');

  for (const f of calls) {
    const days = daysUntil(f.record.shutdown, today);
    out(`✗ ${f.record.id}  ${f.model} ${describe(days)} (${f.record.shutdown})`);
    out(`  ${f.path}:${f.line} → ${f.record.replacement ?? 'no automatic replacement'}`);
    for (const b of f.blockers) out(`  ! ${b.message}`);
    out(`  ${f.record.source}`);
  }
  if (mentions.length) {
    out(`\n${mentions.length} possible mention(s), no evidence they reach a call. Check by hand; fix skips them:`);
    for (const f of mentions) out(`  ? ${f.path}:${f.line}  ${f.model} (${f.record.shutdown})`);
  }
  if (findings.length === 0) return 0;

  if (command === 'fix') {
    const fixable = findings.filter(isFixable);
    for (const path of new Set(fixable.map((f) => f.path))) {
      const text = readFileSync(path, 'utf8');
      writeFileSync(path, fixText(text, fixable.filter((f) => f.path === path)));
    }
    const left = calls.length - fixable.length;
    out(`\nRewrote ${fixable.length} call(s). ${left} need a manual change. Review the diff and run your tests.`);
    return left ? 1 : 0;
  }
  return calls.some((f) => daysUntil(f.record.shutdown, today) <= within) ? 1 : 0;
}
