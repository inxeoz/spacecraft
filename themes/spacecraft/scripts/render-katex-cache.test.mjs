import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CACHE_VERSION,
  cacheKey,
  extractMathExpressions,
  getKatexVersion,
  isCacheCurrent,
  renderMath,
} from './render-katex-cache.mjs';

test('extracts block, inline, alternate-delimiter and shortcode math', () => {
  const md = [
    '---',
    'title: x',
    '---',
    '',
    'Block $$\\frac{1}{2}$$ and inline $x^2$ plus \\( n = 10 \\).',
    '',
    '{{< katex block >}}\\sum_{i=1}^n i{{< /katex >}}',
  ].join('\n');
  assert.deepEqual(extractMathExpressions(md), [
    { source: '\\frac{1}{2}', type: 'block' },
    { source: 'n = 10', type: 'inline' },
    { source: '\\sum_{i=1}^n i', type: 'block' },
    { source: 'x^2', type: 'inline' },
  ]);
});

test('ignores currency, selector strings, single-letter escapes and code', () => {
  const md = [
    'Cost $100 and $(\'sel\') and \\s are not math.',
    '',
    '`$\\frac{1}{2}$` is inline code.',
    '',
    '```js',
    'const y = $\\frac{1}{2}$;',
    '```',
  ].join('\n');
  assert.deepEqual(extractMathExpressions(md), []);
});

test('front matter values are not treated as math', () => {
  const md = ['---', 'title: "$x^2$"', '---', '', 'No math here.'].join('\n');
  assert.deepEqual(extractMathExpressions(md), []);
});

test('cache key is stable and varies with type and source', () => {
  const key = cacheKey('inline', 'x^2');
  assert.match(key, /^[0-9a-f]{64}$/);
  assert.equal(key, cacheKey('inline', 'x^2'));
  assert.notEqual(key, cacheKey('block', 'x^2'));
  assert.notEqual(key, cacheKey('inline', 'x_2'));
});

test('cache is reused only when schema and installed KaTeX version match', () => {
  const version = getKatexVersion();
  assert.notEqual(version, 'unknown');
  assert.ok(isCacheCurrent({ _version: CACHE_VERSION, _katex_version: version }));
  assert.ok(!isCacheCurrent({ _version: CACHE_VERSION - 1, _katex_version: version }));
  assert.ok(!isCacheCurrent({ _version: CACHE_VERSION, _katex_version: '0.0.0' }));
  assert.ok(!isCacheCurrent({}));
  assert.ok(!isCacheCurrent(null));
});

test('math renders in inline and display mode', () => {
  assert.match(renderMath('x^2', 'inline'), /class="katex"/);
  assert.match(renderMath('x^2', 'block'), /katex-display/);
});
