import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const REGISTRY_DIR = fileURLToPath(new URL('../registry', import.meta.url));

export function loadRegistry(dir = REGISTRY_DIR) {
  return readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith('.yml'))
    .sort()
    .map((f) => parse(readFileSync(join(dir, f), 'utf8')));
}
