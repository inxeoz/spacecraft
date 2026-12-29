#!/usr/bin/env node
// Verifies that every top-level content directory holding published markdown
// is listed in hugo.toml's params.mainSections. Hugo derives a page's type
// from its first content folder, so a folder missing here is silently hidden
// from the home page and the search index. Dependency-free.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(__dirname, '..');
const HUGO_CONFIG = join(SITE_ROOT, 'hugo.toml');
const CONTENT_DIR = join(SITE_ROOT, 'content');

export function parseMainSections(config) {
  const match = config.match(/^\s*mainSections\s*=\s*\[([^\]]*)\]/m);
  if (!match) throw new Error('mainSections not found in hugo.toml');
  const sections = [];
  const quoted = /"([^"]*)"|'([^']*)'/g;
  let m;
  while ((m = quoted.exec(match[1])) !== null) {
    sections.push(m[1] !== undefined ? m[1] : m[2]);
  }
  return sections;
}

export function isDraft(markdown) {
  const fm = markdown.match(/^(?:---|\+\+\+)\r?\n([\s\S]*?)\r?\n(?:---|\+\+\+)\s*(?:\r?\n|$)/);
  if (!fm) return false; // no front matter means published
  return /^\s*draft\s*[:=]\s*true\b/im.test(fm[1]);
}

const TOP_LEVEL_PAGE_SECTION = 'page';

function isContentDirectory(entry) {
  return entry.isDirectory() && !entry.name.startsWith('.') && !entry.name.startsWith('_');
}

function* walkMarkdown(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walkMarkdown(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) yield full;
  }
}

export function publishedSections(contentDir) {
  const sections = [];
  for (const entry of readdirSync(contentDir, { withFileTypes: true })) {
    if (!isContentDirectory(entry)) continue;
    let published = false;
    for (const file of walkMarkdown(join(contentDir, entry.name))) {
      if (!isDraft(readFileSync(file, 'utf8'))) { published = true; break; }
    }
    if (published) sections.push(entry.name);
  }
  return sections.sort();
}

export function staleMainSections(sections, contentDir) {
  const folders = new Set(
    readdirSync(contentDir, { withFileTypes: true })
      .filter(isContentDirectory)
      .map(entry => entry.name)
  );
  return sections.filter(name => name !== TOP_LEVEL_PAGE_SECTION && !folders.has(name));
}

export function main() {
  const configuredList = parseMainSections(readFileSync(HUGO_CONFIG, 'utf8'));
  const configured = new Set(configuredList);
  const published = publishedSections(CONTENT_DIR);
  const missing = published.filter(name => !configured.has(name));
  const stale = staleMainSections(configuredList, CONTENT_DIR);

  if (missing.length || stale.length) {
    if (missing.length) {
      process.stderr.write(
        `[check-sections] ERROR: published content section(s) missing from mainSections in hugo.toml: ${missing.join(', ')}\n`
      );
    }
    if (stale.length) {
      process.stderr.write(
        `[check-sections] ERROR: mainSections entries with no content folder in hugo.toml: ${stale.join(', ')}\n`
      );
    }
    return 1;
  }
  process.stdout.write(
    `[check-sections] OK: all ${published.length} published content section(s) are in mainSections.\n`
  );
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
