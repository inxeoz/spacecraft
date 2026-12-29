import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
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
import { renderColorSchemes } from '../themes/spacecraft/scripts/render-color-schemes.mjs';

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

test('committed KaTeX cache matches regenerated cache', () => {
  assert.equal(regeneratedKatexCache(), readFileSync(join(ROOT, 'data/katex-cache.json'), 'utf8'));
});

test('committed Mermaid manifest matches regenerated manifest', () => {
  assert.equal(regeneratedMermaidManifest(), readFileSync(join(ROOT, 'data/mermaid-manifest.json'), 'utf8'));
});

test('committed color-schemes.css matches color-schemes.yaml', () => {
  assert.equal(renderColorSchemes().css, readFileSync(join(ROOT, 'themes/spacecraft/assets/css/color-schemes.css'), 'utf8'));
});

test('every Mermaid manifest entry has an SVG in static/mermaid-cache', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'data/mermaid-manifest.json'), 'utf8'));
  for (const file of Object.values(manifest.diagrams)) {
    assert.ok(readFileSync(join(ROOT, 'static/mermaid-cache', file), 'utf8').length > 0, `${file} must exist`);
  }
});

test('hugo --minify builds the site', () => {
  const dir = mkdtempSync(join(tmpdir(), 'spacecraft-build-'));
  try {
    const result = spawnSync('hugo', ['--minify', '--destination', dir, '--cacheDir', join(dir, 'cache')], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: Number(process.env.HUGO_BUILD_TIMEOUT_MS) || 30000
    });
    const diag = [result.error && result.error.message, `status=${result.status}`, result.signal && `signal=${result.signal}`, result.stderr, result.stdout]
      .filter(Boolean).join('\n');
    assert.equal(result.status, 0, diag);
    assert.ok(existsSync(join(dir, 'index.html')), 'hugo must emit index.html');
    assert.ok(existsSync(join(dir, 'index.json')), 'hugo must emit index.json');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
