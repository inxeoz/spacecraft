import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDraft, parseMainSections, publishedSections, staleMainSections } from './check-sections.mjs';

test('parses quoted mainSections from hugo.toml', () => {
  const sections = parseMainSections('[params]\n  mainSections = ["page", "ai", "cloudflare"]\n');
  assert.deepEqual(sections, ['page', 'ai', 'cloudflare']);
  assert.throws(() => parseMainSections('title = "x"'), /mainSections/);
});

test('draft detection handles YAML and TOML front matter', () => {
  assert.equal(isDraft('---\ntitle: x\ndraft: true\n---\nbody'), true);
  assert.equal(isDraft('+++\ntitle = "x"\ndraft = true\n+++\nbody'), true);
  assert.equal(isDraft('---\ntitle: x\ndraft: false\n---\nbody'), false);
  assert.equal(isDraft('# no front matter\nbody'), false);
});

test('publishedSections reports only folders with non-draft markdown', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-sections-test-'));
  try {
    for (const dir of ['published', 'drafted', 'empty', '_ignored']) mkdirSync(join(root, dir));
    writeFileSync(join(root, 'published', 'a.md'), '# hello\n');
    writeFileSync(join(root, 'drafted', 'b.md'), '---\ndraft: true\n---\n# hidden\n');
    writeFileSync(join(root, '_ignored', 'c.md'), '# ignored\n');
    assert.deepEqual(publishedSections(root), ['published']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('staleMainSections reports entries with no content folder', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-sections-test-'));
  try {
    mkdirSync(join(root, 'ai'));
    assert.deepEqual(staleMainSections(['page', 'ai', 'posts', '_hidden'], root), ['posts', '_hidden']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
