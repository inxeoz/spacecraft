import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { SITE_ROOT, CONTENT_DIR, walkDir } from '../themes/spacecraft/scripts/lib/content.mjs';

const STATIC = join(SITE_ROOT, 'static');

function stripCode(markdown) {
  const lines = [];
  let fence = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (!fence) {
      const open = line.match(/^ {0,3}(`{3,}|~{3,})/);
      const info = open ? line.slice(open[0].length) : '';
      if (open && !(open[1][0] === '`' && info.includes('`'))) fence = open[1];
      else lines.push(line);
      continue;
    }
    const close = line.match(new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ ]*$`));
    if (close) fence = null;
  }
  return { body: lines.join('\n'), unclosed: Boolean(fence) };
}

function slug(text) {
  return text
    .replace(/\{#[^}]+\}/g, '')
    .replace(/<[^>]+>/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s/g, '-');
}

function headingIds(body) {
  const ids = new Set();
  for (const m of body.matchAll(/\bid=["']([^"']+)["']/g)) ids.add(m[1]);
  for (const m of body.matchAll(/\{#([\w-]+)\}/g)) ids.add(m[1]);
  const seen = new Map();
  for (const m of body.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)) {
    const s = slug(m[1]);
    if (!s) continue;
    const count = (seen.get(s) || 0) + 1;
    seen.set(s, count);
    ids.add(count === 1 ? s : `${s}-${count - 1}`);
  }
  return ids;
}

const files = [...walkDir(CONTENT_DIR)];

test('markdown code fences are balanced', () => {
  for (const file of files) {
    assert.equal(stripCode(readFileSync(file, 'utf8')).unclosed, false, `${file} has an unclosed code fence`);
  }
});

test('same-file anchor links resolve to a heading or HTML id', () => {
  for (const file of files) {
    const { body } = stripCode(readFileSync(file, 'utf8'));
    const ids = headingIds(body);
    for (const ref of body.matchAll(/(?:\[[^\]]*\]\(#|\bhref="?#)([^)\s"'>]+)/g)) {
      assert.ok(ids.has(ref[1]), `${file} has dead anchor #${ref[1]}`);
    }
  }
});

test('internal page and media links resolve to a file', () => {
  for (const file of files) {
    const { body } = stripCode(readFileSync(file, 'utf8'));
    const refs = [
      ...[...body.matchAll(/\]\((\/(?:[^)#?\s]+)|\.\.?\/[^)#?\s]+)/g)].map(m => m[1]),
      ...[...body.matchAll(/(?:href|src)="(\/(?:[^"#?]+)|\.\.?\/[^"#?]+)/g)].map(m => m[1])
    ];
    for (const ref of refs) {
      let path = ref.split('#')[0].replace(/\/$/, '');
      if (!path || /^\/(tags|categories)\//.test(path)) continue;
      if (path.endsWith('/.md')) path = path.slice(0, -4) || '/';
      const isRoot = path.startsWith('/');
      const rel = path.replace(/^\//, '');
      if (isRoot && rel.split('/').includes('..')) continue;
      const resolved = resolve(dirname(file), rel);
      const pagePath = isRoot ? join(CONTENT_DIR, rel) : resolved;
      const candidates = isRoot
        ? [join(STATIC, rel), `${pagePath}.md`, join(pagePath, 'index.md')]
        : [resolved, `${resolved}.md`, join(resolved, 'index.md')];
      assert.ok(candidates.some(c => existsSync(c)), `${file} has broken link ${ref}`);
    }
  }
});
