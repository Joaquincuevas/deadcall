import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';
import { isCatalogPath, isDoubtfulPath, isMention, isTestPath, reachesCall, skeleton } from './context.js';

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
  if (e === '.ini') return trimmed.startsWith('#') || trimmed.startsWith(';');
  if (e === '.py' || CONFIG.has(e) || isEnv(basename(path))) return trimmed.startsWith('#');
  return false;
}

// Code files match only a whole quoted string. Config files also match bare values.
function pattern(model, path) {
  const id = escape(model);
  const e = ext(path);
  const quoted = `(?<=(["'\`]))${id}(?=\\1)`;
  const comment = e === '.ini' ? '[#;]' : '#';
  const bare = `(?<=[:=][ \\t]*)${id}(?=(?:[ \\t]+${comment}.*)?[ \\t]*$)`;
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
  const e = ext(path);
  const isCode = CODE.has(e);
  const code = isCode ? skeleton(text, e) : '';
  const starts = [0];
  for (const m of text.matchAll(/\n/g)) starts.push(m.index + 1);
  // True when the name at this position is only mentioned, not used.
  const skip = (line, i, m) => {
    const quoted = /["'`]/.test(line[m.index - 1] ?? '');
    if (!isCode) {
      // A quoted list item or lookup key in a config file.
      if (!quoted) return false;
      const head = line.slice(0, m.index - 1);
      const tail = line.slice(m.index + m[0].length + 1);
      return /^\s*-\s*$|\[[^\]]*$/.test(head) || /^\s*:/.test(tail);
    }
    const open = starts[i] + m.index - 1;
    if (code[open] === '\x01') return true; // comment or docstring
    if (code[open] === '_') return false; // quoted inside another string
    return isMention(bare, open, open + m[0].length + 1);
  };
  // The source with comments blanked, for reading what is assigned to what.
  const source = isCode ? [...code].map((c, i) => (c === '\x01' ? ' ' : text[i])).join('') : '';
  const bare = isCode ? code.replaceAll('\x01', ' ') : '';
  // High when there is evidence the name reaches a call; low names are only warned about.
  const confidence = (line, i, m) => {
    if (!isCode) return reachesCall(line.slice(0, m.index).replace(/["'`]$/, '')) ? 'high' : 'low';
    const open = starts[i] + m.index - 1;
    // Inside another string only a request body counts: '{"model": "x"}'.
    if (code[open] === '_') {
      return /\\?["']model\\?["']\s*:\s*$/.test(source.slice(0, open)) ? 'high' : 'low';
    }
    return reachesCall(source.slice(Math.max(0, open - 2000), open), source) ? 'high' : 'low';
  };
  for (const record of records) {
    const blockers = blockersFor(record, text);
    for (const model of record.match.models) {
      const re = pattern(model, path);
      const needsContext = record.match.requireContext?.includes(model);
      lines.forEach((line, i) => {
        if (!isCode && isCommentLine(line, path)) return;
        for (const m of line.matchAll(re)) {
          if (skip(line, i, m)) continue;
          const level = confidence(line, i, m);
          if (needsContext && level === 'low') continue;
          findings.push({ path, line: i + 1, column: m.index + 1, model, record, blockers, confidence: level });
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

// Tests and price catalogs name models without depending on them. A file passed directly is always scanned.
function isIgnored(root, path) {
  const rel = relative(root, path).replaceAll('\\', '/');
  return rel !== '' && (isTestPath(rel) || isCatalogPath(rel, ext(path)));
}

export function scanPath(root, records) {
  return walk(root)
    .filter((path) => !isIgnored(root, path))
    .filter((path) => statSync(path).size <= MAX_BYTES)
    .flatMap((path) => {
      const findings = scanText(readFileSync(path, 'utf8'), path, records);
      const doubtful = isDoubtfulPath(relative(root, path).replaceAll('\\', '/'));
      return doubtful ? findings.map((f) => ({ ...f, confidence: 'low' })) : findings;
    });
}
