import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CACHE_VERSION,
  cacheKey,
  extractMathExpressions,
  getKatexVersion,
  renderMath,
  walkDir as walkMathContent,
} from '../themes/spacecraft/scripts/render-katex-cache.mjs';
import {
  CONFIG_FINGERPRINT,
  buildManifest,
  extractMermaidBlocks,
  walkDir as walkMermaidContent,
} from '../themes/spacecraft/scripts/render-mermaid-cache.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function regeneratedKatexCache() {
  const found = new Map();
  for (const file of walkMathContent(join(ROOT, 'content'))) {
    for (const expr of extractMathExpressions(readFileSync(file, 'utf8'))) {
      const key = cacheKey(expr.type, expr.source);
      if (!found.has(key)) found.set(key, expr);
    }
  }
  const cache = { _version: CACHE_VERSION, _katex_version: getKatexVersion() };
  for (const [key, expr] of found) cache[key] = renderMath(expr.source, expr.type);
  return JSON.stringify(cache, null, 2) + '\n';
}

function regeneratedMermaidManifest() {
  const diagrams = {};
  for (const file of walkMermaidContent(join(ROOT, 'content'))) {
    for (const source of extractMermaidBlocks(readFileSync(file, 'utf8'))) {
      if (!source) continue;
      const hash = createHash('sha256').update(source).digest('hex');
      diagrams[hash] = `${hash}.svg`;
    }
  }
  return JSON.stringify(buildManifest(diagrams, CONFIG_FINGERPRINT), null, 2) + '\n';
}

test('KaTeX cache regeneration is deterministic and stamped with the installed version', t => {
  const first = regeneratedKatexCache();
  const second = regeneratedKatexCache();
  assert.equal(first, second, 'two regenerations must produce identical bytes');
  assert.ok(first.includes(`"_katex_version": "${getKatexVersion()}"`));
  t.diagnostic('Live cache regeneration is not executed: it rewrites committed data files.');
});

test('Mermaid manifest regeneration is deterministic and timestamp-free', () => {
  const first = regeneratedMermaidManifest();
  const second = regeneratedMermaidManifest();
  assert.equal(first, second, 'two regenerations must produce identical bytes');
  assert.ok(!first.includes('generated_at'), 'no wall-clock stamp in the committed manifest');
});
