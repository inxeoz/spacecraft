import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Shared paths and file helpers for the pre-render scripts. Keep this module
// free of renderer-specific logic so both scripts can use it.
export const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
export const THEME_DIR = join(SCRIPTS_DIR, '..', '..');
export const SITE_ROOT = join(THEME_DIR, '..', '..');
export const CONTENT_DIR = join(SITE_ROOT, 'content');
export const DATA_DIR = join(SITE_ROOT, 'data');

export function* walkDir(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) yield* walkDir(fullPath);
    else if (entry.isFile() && entry.name.endsWith('.md')) yield fullPath;
  }
}

export function readJsonIfExists(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return null;
  }
}

export function writeJsonAtomic(path, data) {
  const dir = dirname(path);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const tmpPath = join(dir, `.${basename(path)}.tmp-${process.pid}`);
  writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  renameSync(tmpPath, path);
}
