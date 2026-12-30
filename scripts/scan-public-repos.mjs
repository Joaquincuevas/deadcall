#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { loadRegistry } from '../src/registry.js';
import { scanPath } from '../src/scan.js';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const HELP = `Usage:
  node scripts/scan-public-repos.mjs [options]

Options:
  --limit <n>          Number of search results to fetch per query (default: 20)
  --max-repos <n>      Optional cap on total repositories to scan after dedup/exclusions
  --min-stars <n>      Minimum GitHub stars filter (default: 500)
  --max-size-kb <n>    Maximum GitHub repo size in KB (default: 50000)
  --pushed-after <d>   ISO date filter for recent activity (default: 2025-06-01)
  --today <YYYY-MM-DD> Reference date for shutdown countdown (default: today UTC)
  --exclude-file <p>   Local newline-separated owner/repo list to skip (never published)
  --out <path>         Write aggregated public JSON report (never includes repo names)
  --audit-out <path>   Write local-only JSONL findings with context for blind review
  --help               Show this help
`;

const QUERIES = [
  'openai in:readme,description,topics',
  'anthropic in:readme,description,topics',
];

function loadExcludeSet(path) {
  const excluded = new Set();
  if (!path) return excluded;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    excluded.add(trimmed.toLowerCase());
  }
  return excluded;
}

function discoverRepos({ limit, maxRepos, minStars, maxSizeKb, pushedAfter, excluded }) {
  const seen = new Set();
  const repos = [];
  for (const base of QUERIES) {
    const q = `${base} is:public stars:>=${minStars} size:<=${maxSizeKb} pushed:>=${pushedAfter} fork:false archived:false`;
    const perPage = Math.min(100, limit);
    let fetched = 0;
    let page = 1;
    while (fetched < limit) {
      const out = execFileSync(
        'gh',
        [
          'api',
          '-X', 'GET',
          'search/repositories',
          '-f', `q=${q}`,
          '-f', 'sort=stars',
          '-f', 'order=desc',
          '-f', `per_page=${perPage}`,
          '-f', `page=${page}`,
          '--jq', '.items[] | [.full_name, .clone_url, .stargazers_count, .pushed_at] | @tsv',
        ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
      const allLines = out.split('\n').filter((l) => l.trim());
      if (allLines.length === 0) break;
      const lines = allLines.slice(0, limit - fetched);
      for (const line of lines) {
        const [fullName, cloneUrl, stars, pushedAt] = line.split('\t');
        const key = (fullName || '').toLowerCase();
        if (!fullName || seen.has(key) || excluded.has(key)) continue;
        seen.add(key);
        repos.push({
          fullName,
          cloneUrl,
          stars: Number(stars),
          pushedAt,
        });
      }
      fetched += lines.length;
      if (allLines.length < perPage) break;
      page += 1;
    }
  }
  repos.sort((a, b) => b.stars - a.stars);
  return maxRepos ? repos.slice(0, maxRepos) : repos;
}

function classifyExt(file) {
  const base = file.split('/').pop() || '';
  if (base === '.env' || base.startsWith('.env.')) return '.env';
  return extname(base).toLowerCase() || 'other';
}

function daysUntil(shutdown, today) {
  return Math.ceil((Date.parse(shutdown) - Date.parse(today)) / 86_400_000);
}

function inc(map, key) {
  map[key] = (map[key] || 0) + 1;
}

function redactSecrets(text) {
  return text
    .replace(/\b(sk-(?:proj-|ant-)?[A-Za-z0-9_-]{16,})\b/g, '[REDACTED_SECRET]')
    .replace(/\b(gh[pousr]_[A-Za-z0-9]{20,})\b/g, '[REDACTED_SECRET]')
    .replace(/\b(AIza[0-9A-Za-z_-]{25,})\b/g, '[REDACTED_SECRET]')
    .replace(/\b(xox[baprs]-[A-Za-z0-9-]{16,})\b/g, '[REDACTED_SECRET]')
    .replace(/\b(AKIA[0-9A-Z]{16})\b/g, '[REDACTED_SECRET]');
}

function formatContext(lines, lineNum, radius = 12) {
  const start = Math.max(0, lineNum - 1 - radius);
  const end = Math.min(lines.length, lineNum + radius);
  const out = [];
  for (let i = start; i < end; i++) {
    const marker = i + 1 === lineNum ? '>' : ' ';
    const content = redactSecrets(lines[i]).slice(0, 200);
    out.push(`${marker}${i + 1}: ${content}`);
  }
  return out.join('\n');
}

function detectSrcCommit() {
  try {
    return execFileSync('git', ['log', '-n', '1', '--format=%H', '--', 'src/'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function main() {
  const { values } = parseArgs({
    options: {
      limit: { type: 'string', default: '20' },
      'max-repos': { type: 'string' },
      'min-stars': { type: 'string', default: '500' },
      'max-size-kb': { type: 'string', default: '50000' },
      'pushed-after': { type: 'string', default: '2025-06-01' },
      today: { type: 'string', default: new Date().toISOString().slice(0, 10) },
      'exclude-file': { type: 'string' },
      out: { type: 'string' },
      'audit-out': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: false,
  });

  if (values.help) {
    process.stdout.write(HELP);
    return;
  }

  const limit = Number(values.limit);
  const maxRepos = values['max-repos'] ? Number(values['max-repos']) : null;
  const minStars = Number(values['min-stars']);
  const maxSizeKb = Number(values['max-size-kb']);
  const pushedAfter = values['pushed-after'];
  const today = values.today;

  if (
    !Number.isInteger(limit) || limit < 1 ||
    (maxRepos !== null && (!Number.isInteger(maxRepos) || maxRepos < 1)) ||
    !Number.isInteger(minStars) || minStars < 0 ||
    !Number.isInteger(maxSizeKb) || maxSizeKb < 1
  ) {
    process.stderr.write('Invalid --limit, --max-repos, --min-stars, or --max-size-kb\n');
    process.exit(2);
  }

  const excluded = loadExcludeSet(values['exclude-file']);
  const records = loadRegistry();
  const repos = discoverRepos({ limit, maxRepos, minStars, maxSizeKb, pushedAfter, excluded });

  const stats = {
    generated_at: new Date().toISOString(),
    reference_date: today,
    detector_src_commit: detectSrcCommit(),
    methodology: {
      queries: QUERIES,
      min_stars: minStars,
      max_size_kb: maxSizeKb,
      pushed_after: pushedAfter,
      limit_per_query: limit,
      max_repos: maxRepos,
      excluded_repos_count: excluded.size,
      exclude_forks: true,
      exclude_archived: true,
      clone_depth: 1,
      anonymized: true,
    },
    totals: {
      repos_discovered: repos.length,
      repos_scanned: 0,
      repos_failed_clone: 0,
      repos_with_findings: 0,
      repos_with_high_findings: 0,
      repos_with_low_findings: 0,
      repos_with_shutdown_within_30d: 0,
      repos_with_dc_2027_0001: 0,
      total_findings: 0,
      high_findings: 0,
      high_autofixable: 0,
      high_blocked_by_params: 0,
      high_manual_only: 0,
      low_findings: 0,
      low_autofixable: 0,
      low_blocked_by_params: 0,
      low_manual_only: 0,
      findings_autofixable: 0,
      findings_blocked_by_params: 0,
      findings_manual_only: 0,
    },
    by_record: {},
    by_record_high: {},
    by_record_low: {},
    by_model: {},
    repos_by_record: {},
    by_file_type: {},
  };

  const auditRows = [];
  const work = mkdtempSync(join(tmpdir(), 'deadcall-scan-'));

  try {
    for (const repo of repos) {
      const dir = join(work, repo.fullName.replace('/', '__'));
      try {
        execFileSync(
          'git',
          ['clone', '--depth', '1', '--quiet', repo.cloneUrl, dir],
          { stdio: 'ignore', timeout: 60_000 },
        );
      } catch {
        stats.totals.repos_failed_clone += 1;
        continue;
      }

      let sha = '';
      try {
        sha = execFileSync('git', ['rev-parse', 'HEAD'], {
          cwd: dir,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
      } catch {}

      stats.totals.repos_scanned += 1;
      const findings = scanPath(dir, records);
      if (findings.length > 0) {
        stats.totals.repos_with_findings += 1;
      }

      const seenRecordsInRepo = new Set();
      let hasWithin30d = false;
      let hasHigh = false;
      let hasLow = false;
      const fileLinesCache = new Map();

      for (const f of findings) {
        const relPath = relative(dir, f.path).replaceAll('\\', '/');
        const conf = f.confidence === 'low' ? 'low' : 'high';
        stats.totals.total_findings += 1;
        if (conf === 'high') {
          hasHigh = true;
          stats.totals.high_findings += 1;
          inc(stats.by_record_high, f.record.id);
        } else {
          hasLow = true;
          stats.totals.low_findings += 1;
          inc(stats.by_record_low, f.record.id);
        }
        inc(stats.by_record, f.record.id);
        inc(stats.by_model, f.model);
        inc(stats.by_file_type, classifyExt(relPath));
        seenRecordsInRepo.add(f.record.id);

        if (daysUntil(f.record.shutdown, today) <= 30) {
          hasWithin30d = true;
        }
        if (!f.record.replacement) {
          stats.totals.findings_manual_only += 1;
          stats.totals[`${conf}_manual_only`] += 1;
        } else if (f.blockers.length > 0) {
          stats.totals.findings_blocked_by_params += 1;
          stats.totals[`${conf}_blocked_by_params`] += 1;
        } else {
          stats.totals.findings_autofixable += 1;
          stats.totals[`${conf}_autofixable`] += 1;
        }

        if (values['audit-out']) {
          let lines = fileLinesCache.get(f.path);
          if (!lines) {
            try {
              lines = readFileSync(f.path, 'utf8').split(/\r?\n/);
            } catch {
              lines = [];
            }
            fileLinesCache.set(f.path, lines);
          }
          const code = redactSecrets((lines[f.line - 1] || '').trim()).slice(0, 200);
          const context = formatContext(lines, f.line, 12);
          auditRows.push(JSON.stringify({
            n: auditRows.length + 1,
            repo: repo.fullName,
            sha,
            path: relPath,
            line: f.line,
            permalink: `https://github.com/${repo.fullName}/blob/${sha}/${relPath}#L${f.line}`,
            model: f.model,
            record: f.record.id,
            confidence: conf,
            blocked: f.blockers.length > 0,
            code,
            context,
          }));
        }
      }

      if (hasHigh) {
        stats.totals.repos_with_high_findings += 1;
      }
      if (hasLow) {
        stats.totals.repos_with_low_findings += 1;
      }

      for (const id of seenRecordsInRepo) {
        inc(stats.repos_by_record, id);
      }
      if (seenRecordsInRepo.has('DC-2027-0001')) {
        stats.totals.repos_with_dc_2027_0001 += 1;
      }
      if (hasWithin30d) {
        stats.totals.repos_with_shutdown_within_30d += 1;
      }

      rmSync(dir, { recursive: true, force: true });
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  const json = JSON.stringify(stats, null, 2) + '\n';
  if (values.out) {
    writeFileSync(values.out, json);
  } else {
    process.stdout.write(json);
  }
  if (values['audit-out']) {
    writeFileSync(values['audit-out'], auditRows.join('\n') + (auditRows.length ? '\n' : ''));
  }
}

main();
