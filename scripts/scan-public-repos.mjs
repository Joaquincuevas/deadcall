#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { loadRegistry } from '../src/registry.js';
import { scanPath } from '../src/scan.js';

const HELP = `Usage:
  node scripts/scan-public-repos.mjs [options]

Options:
  --limit <n>          Number of repos to scan per query (default: 20)
  --min-stars <n>      Minimum GitHub stars filter (default: 500)
  --max-size-kb <n>    Maximum GitHub repo size in KB (default: 50000)
  --pushed-after <d>   ISO date filter for recent activity (default: 2025-06-01)
  --today <YYYY-MM-DD> Reference date for shutdown countdown (default: today UTC)
  --out <path>         Write aggregated public JSON report (never includes repo names)
  --audit-out <path>   Write local-only sample findings for manual false-positive review
  --help               Show this help
`;

const QUERIES = [
  'openai in:readme,description,topics',
  'anthropic in:readme,description,topics',
];

function discoverRepos({ limit, minStars, maxSizeKb, pushedAfter }) {
  const seen = new Set();
  const repos = [];
  for (const base of QUERIES) {
    const q = `${base} is:public stars:>=${minStars} size:<=${maxSizeKb} pushed:>=${pushedAfter} fork:false archived:false`;
    const perPage = Math.min(limit, 100);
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
        '--jq', '.items[] | [.full_name, .clone_url, .stargazers_count, .pushed_at] | @tsv',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    for (const line of out.split('\n')) {
      if (!line.trim()) continue;
      const [fullName, cloneUrl, stars, pushedAt] = line.split('\t');
      if (!fullName || seen.has(fullName)) continue;
      seen.add(fullName);
      repos.push({
        fullName,
        cloneUrl,
        stars: Number(stars),
        pushedAt,
      });
    }
  }
  return repos.sort((a, b) => b.stars - a.stars);
}

function classifyExt(file) {
  const base = file.split('/').pop() || '';
  if (base === '.env' || base.startsWith('.env.')) return '.env';
  return extname(base).toLowerCase() || 'other';
}

function isTestPath(file) {
  const normalized = file.replaceAll('\\', '/');
  return /(^|\/)(tests?|__tests__|fixtures?|mocks?)(\/|$)|(^|\/)test_[^/]+\.|(\.|_)(test|spec)\./i.test(normalized);
}

function daysUntil(shutdown, today) {
  return Math.ceil((Date.parse(shutdown) - Date.parse(today)) / 86_400_000);
}

function inc(map, key) {
  map[key] = (map[key] || 0) + 1;
}

function main() {
  const { values } = parseArgs({
    options: {
      limit: { type: 'string', default: '20' },
      'min-stars': { type: 'string', default: '500' },
      'max-size-kb': { type: 'string', default: '50000' },
      'pushed-after': { type: 'string', default: '2025-06-01' },
      today: { type: 'string', default: new Date().toISOString().slice(0, 10) },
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
  const minStars = Number(values['min-stars']);
  const maxSizeKb = Number(values['max-size-kb']);
  const pushedAfter = values['pushed-after'];
  const today = values.today;

  if (
    !Number.isInteger(limit) || limit < 1 ||
    !Number.isInteger(minStars) || minStars < 0 ||
    !Number.isInteger(maxSizeKb) || maxSizeKb < 1
  ) {
    process.stderr.write('Invalid --limit, --min-stars, or --max-size-kb\n');
    process.exit(2);
  }

  const records = loadRegistry();
  const repos = discoverRepos({ limit, minStars, maxSizeKb, pushedAfter });

  const stats = {
    generated_at: new Date().toISOString(),
    reference_date: today,
    methodology: {
      queries: QUERIES,
      min_stars: minStars,
      max_size_kb: maxSizeKb,
      pushed_after: pushedAfter,
      limit_per_query: limit,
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
      repos_with_non_test_findings: 0,
      repos_with_shutdown_within_30d: 0,
      repos_with_dc_2027_0001: 0,
      repos_with_non_test_dc_2027_0001: 0,
      total_findings: 0,
      findings_non_test: 0,
      findings_in_tests: 0,
      findings_autofixable: 0,
      findings_blocked_by_params: 0,
      findings_manual_only: 0,
    },
    by_record: {},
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

      stats.totals.repos_scanned += 1;
      const findings = scanPath(dir, records);
      if (findings.length > 0) {
        stats.totals.repos_with_findings += 1;
      }

      const seenRecordsInRepo = new Set();
      const seenNonTestRecordsInRepo = new Set();
      let hasWithin30d = false;

      for (const f of findings) {
        const relPath = relative(dir, f.path).replaceAll('\\', '/');
        const inTest = isTestPath(relPath);
        stats.totals.total_findings += 1;
        if (inTest) {
          stats.totals.findings_in_tests += 1;
        } else {
          stats.totals.findings_non_test += 1;
          seenNonTestRecordsInRepo.add(f.record.id);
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
        } else if (f.blockers.length > 0) {
          stats.totals.findings_blocked_by_params += 1;
        } else {
          stats.totals.findings_autofixable += 1;
        }

        if (values['audit-out']) {
          let snippet = '';
          try {
            const lines = readFileSync(f.path, 'utf8').split(/\r?\n/);
            snippet = (lines[f.line - 1] || '').trim().slice(0, 160);
          } catch {}
          auditRows.push(JSON.stringify({
            repo: repo.fullName,
            stars: repo.stars,
            file: relPath,
            line: f.line,
            record: f.record.id,
            model: f.model,
            blocked: f.blockers.length > 0,
            snippet,
          }));
        }
      }

      for (const id of seenRecordsInRepo) {
        inc(stats.repos_by_record, id);
      }
      if (seenNonTestRecordsInRepo.size > 0) {
        stats.totals.repos_with_non_test_findings += 1;
      }
      if (seenRecordsInRepo.has('DC-2027-0001')) {
        stats.totals.repos_with_dc_2027_0001 += 1;
      }
      if (seenNonTestRecordsInRepo.has('DC-2027-0001')) {
        stats.totals.repos_with_non_test_dc_2027_0001 += 1;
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
