import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'vendor', '.venv', 'venv', '__pycache__', '.next']);
const JS = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx']);
const CODE = new Set([...JS, '.py', '.json']);
const CONFIG = new Set(['.yml', '.yaml', '.toml', '.ini']);
const MAX_BYTES = 1_000_000;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ext = (path) => extname(basename(path)).toLowerCase();
const isEnv = (name) => name === '.env' || name.startsWith('.env.') || name.endsWith('.env');

export function isScannable(path) {
  const name = basename(path);
  const e = ext(path);
  return CODE.has(e) || CONFIG.has(e) || isEnv(name);
}

function isCommentLine(line, path) {
  const trimmed = line.trimStart();
  const e = ext(path);
  if (JS.has(e)) return trimmed.startsWith('//');
  if (e === '.ini') return trimmed.startsWith('#') || trimmed.startsWith(';');
  if (e === '.py' || CONFIG.has(e) || isEnv(basename(path))) return trimmed.startsWith('#');
  return false;
}

// Code files match only a whole quoted string. Config files also match bare values.
function pattern(model, path) {
  const id = escape(model);
  const e = ext(path);
  const quoted = `(?<=(["'\`]))${id}(?=\\1)`;
  const prefix = e === '.yml' || e === '.yaml' ? '[:=][ \\t]*|^[ \\t]*-[ \\t]+' : '[:=][ \\t]*';
  const comment = e === '.ini' ? '[#;]' : '#';
  const bare = `(?<=${prefix})${id}(?=(?:[ \\t]+${comment}.*)?[ \\t]*$)`;
  const config = CONFIG.has(e) || isEnv(basename(path));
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
        if (isCommentLine(line, path)) return;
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
