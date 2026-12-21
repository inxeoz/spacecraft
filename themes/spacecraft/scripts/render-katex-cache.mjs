#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import katex from 'katex';
import { THEME_DIR, CONTENT_DIR, DATA_DIR, walkDir, readJsonIfExists, writeJsonAtomic } from './lib/content.mjs';

const CACHE_PATH = join(DATA_DIR, 'katex-cache.json');

// Bump when the cache schema or render settings change — a mismatch forces a
// full re-render instead of trusting stale cached HTML (e.g. entries that were
// rendered with throwOnError:false and silently contain error markup).
const CACHE_VERSION = 2;
const KATEX_VERSION = getKatexVersion();

function getKatexVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(THEME_DIR, 'node_modules', 'katex', 'package.json'), 'utf-8'));
    return pkg.version;
  } catch {
    return 'unknown';
  }
}

// Cached HTML is reusable only when the schema and installed KaTeX version
// still match the ones that produced it.
function isCacheCurrent(existing) {
  return Boolean(existing) && existing._version === CACHE_VERSION && existing._katex_version === KATEX_VERSION;
}

// \command (2+ letters like \frac, \sum) or explicit superscript/subscript ^ _
// Excludes JS regex escapes like \s, \n, \d which are single letters
const LATEX_INDICATOR = /\\[a-zA-Z]{2,}|[\^_]/;

function extractMathExpressions(content) {
  // base = frontmatter, fenced code, and inline code stripped. Indented-code
  // stripping is applied separately AFTER the \(...\) / \[...\] passes: math
  // nested inside list items is 4-space indented (valid passthrough for
  // goldmark, not a code block), and the crude line-based indented-code regex
  // would otherwise swallow it. Over-extracting into the cache is harmless
  // (unused entries) — under-extracting causes the fallback.
  const base = content
    .replace(/^---[\s\S]*?^---\s*\n/m, '')         // strip frontmatter
    .replace(/^```[^\n]*\n[\s\S]*?^```\s*\n?/gm, '') // strip fenced code blocks
    .replace(/`[^`\n]+`/g, '');                      // strip inline code

  const stripped = base.replace(/^(    |\t)[^\n]+$/gm, ''); // strip indented code blocks

  const exprs = [];

  // Block: \[...\] (may span multiple lines, may be nested in list items)
  const altBlockRe = /\\\[([\s\S]*?)\\\]/g;
  let m;
  while ((m = altBlockRe.exec(base)) !== null) {
    const src = m[1].trim();
    if (src) exprs.push({ source: src, type: 'block' });
  }

  // Block: $$...$$ (may span multiple lines)
  const blockRe = /\$\$([\s\S]*?)\$\$/g;
  while ((m = blockRe.exec(stripped)) !== null) {
    const src = m[1].trim();
    if (src) exprs.push({ source: src, type: 'block' });
  }

  // Inline: \(...\) — unlike $, these are unambiguous math delimiters, so no
  // LaTeX-character requirement (covers bare expressions like \( n = 10 \)).
  const altInlineRe = /\\\(([^\n]*?)\\\)/g;
  while ((m = altInlineRe.exec(base)) !== null) {
    const src = m[1].trim();
    if (src) exprs.push({ source: src, type: 'inline' });
  }

  // Shortcode: {{< katex >}}...{{< /katex >}} (inline) and
  // {{< katex block >}}... / {{< katex block="true" >}}... (block)
  const shortcodeRe = /\{\{<\s*katex\b([^>]*)>\}\}([\s\S]*?)\{\{<\s*\/katex\s*>\}\}/g;
  while ((m = shortcodeRe.exec(base)) !== null) {
    const args = m[1] || '';
    const isBlock = /block\s*=\s*"true"/.test(args) || /(^|\s)block(\s|$)/.test(args);
    const src = m[2].trim();
    if (src) exprs.push({ source: src, type: isBlock ? 'block' : 'inline' });
  }

  // Inline: $...$ — require at least one LaTeX character to avoid matching
  // JS $('selector') calls, currency amounts, etc.
  const inlineRe = /(?<!\$)\$(?!\$)([^\n$]+?)(?<!\$)\$(?!\$)/g;
  while ((m = inlineRe.exec(stripped)) !== null) {
    const src = m[1].trim();
    if (src && LATEX_INDICATOR.test(src)) exprs.push({ source: src, type: 'inline' });
  }

  return exprs;
}

function cacheKey(type, source) {
  return createHash('sha256').update(`${type}:${source}`).digest('hex');
}

function render(source, type) {
  return katex.renderToString(source, {
    displayMode: type === 'block',
    throwOnError: true,
    output: 'html',
  });
}

function main() {
  const startedAt = Date.now();
  process.stdout.write('[katex-cache] Scanning content/ for math expressions...\n');

  const found = new Map();

  for (const filePath of walkDir(CONTENT_DIR)) {
    const content = readFileSync(filePath, 'utf-8');
    for (const expr of extractMathExpressions(content)) {
      const key = cacheKey(expr.type, expr.source);
      if (!found.has(key)) found.set(key, { ...expr, filePath });
    }
  }

  if (found.size === 0) {
    process.stdout.write('[katex-cache] No math expressions found.\n');
    writeCache({ _version: CACHE_VERSION, _katex_version: KATEX_VERSION });
    process.stdout.write(`[katex-cache] Done in ${Date.now() - startedAt}ms.\n`);
    return;
  }

  process.stdout.write(`[katex-cache] Found ${found.size} unique expression(s).\n`);

  let existing = readJsonIfExists(CACHE_PATH) || {};
  if (!isCacheCurrent(existing)) {
    process.stdout.write('[katex-cache] Cache schema or KaTeX version changed — re-rendering all expressions.\n');
    existing = {};
  }

  let rendered = 0;
  let cached = 0;
  let failed = 0;
  const result = { _version: CACHE_VERSION, _katex_version: KATEX_VERSION };

  for (const [key, { source, type, filePath }] of found) {
    if (existing[key]) {
      result[key] = existing[key];
      cached++;
      continue;
    }
    const renderStart = Date.now();
    try {
      result[key] = render(source, type);
      rendered++;
      process.stdout.write(`[katex-cache] Rendered ${key.slice(0, 12)} in ${Date.now() - renderStart}ms (${filePath}).\n`);
    } catch (err) {
      failed++;
      process.stderr.write(`[katex-cache] ERROR: failed to render "${source}" from ${filePath}: ${err.message}\n`);
    }
  }

  writeCache(result);
  process.stdout.write(`[katex-cache] Done: ${rendered} rendered, ${cached} cached, ${failed} failed in ${Date.now() - startedAt}ms.\n`);
  if (failed > 0) process.exitCode = 1;
}

function writeCache(data) {
  writeJsonAtomic(CACHE_PATH, data);
  process.stdout.write(`[katex-cache] Cache written: ${CACHE_PATH}\n`);
}

export { extractMathExpressions, cacheKey, walkDir, render as renderMath, getKatexVersion, isCacheCurrent, CACHE_VERSION };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
