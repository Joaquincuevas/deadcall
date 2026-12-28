import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'vendor', '.venv', 'venv', '__pycache__', '.next']);
const CODE = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.py', '.json']);
const CONFIG = new Set(['.yml', '.yaml', '.toml', '.ini']);
const MAX_BYTES = 1_000_000;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isEnv = (name) => name === '.env' || name.startsWith('.env.') || name.endsWith('.env');

export function isScannable(path) {
  const name = basename(path);
  return CODE.has(extname(name)) || CONFIG.has(extname(name)) || isEnv(name);
}

// Code files match only a whole quoted string. Config files also match bare values.
function pattern(model, path) {
  const id = escape(model);
  const quoted = `(?<=(["'\`]))${id}(?=\\1)`;
  const bare = `(?<=[:=][ \\t]*)${id}(?=[ \\t]*(?:#.*)?$)`;
  const config = CONFIG.has(extname(path)) || isEnv(basename(path));
  return new RegExp(config ? `${quoted}|${bare}` : quoted, 'g');
}

// Parameters elsewhere in the file that the replacement model may reject.
function blockersFor(record, text) {
  return (record.blockers ?? []).filter(
    (b) => new RegExp(b.pattern).test(text) && !(b.unless && new RegExp(b.unless).test(text)),
  );
}

export function scanText(text, path, records) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  for (const record of records) {
    const blockers = blockersFor(record, text);
    for (const model of record.match.models) {
      const re = pattern(model, path);
      lines.forEach((line, i) => {
        for (const m of line.matchAll(re)) {
          findings.push({ path, line: i + 1, column: m.index + 1, model, record, blockers });
        }
      });
    }
  }
  return findings;
}

export function walk(root) {
  if (statSync(root).isFile()) return [root];
  return readdirSync(root, { withFileTypes: true }).flatMap((e) => {
    const path = join(root, e.name);
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : walk(path);
    return e.isFile() && isScannable(path) ? [path] : [];
  });
}

export function scanPath(root, records) {
  return walk(root)
    .filter((path) => statSync(path).size <= MAX_BYTES)
    .flatMap((path) => scanText(readFileSync(path, 'utf8'), path, records));
}
