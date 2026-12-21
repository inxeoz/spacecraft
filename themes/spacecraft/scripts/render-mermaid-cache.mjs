#!/usr/bin/env node
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, mkdtempSync, rmSync, unlinkSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { execSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { THEME_DIR, SITE_ROOT, CONTENT_DIR, DATA_DIR, walkDir, readJsonIfExists, writeJsonAtomic } from './lib/content.mjs';

const execFileAsync = promisify(execFile);
const CACHE_DIR = join(SITE_ROOT, 'static', 'mermaid-cache');
const MANIFEST_PATH = join(DATA_DIR, 'mermaid-manifest.json');
const PUPPETEER_CONFIG = join(THEME_DIR, 'mermaid', 'puppeteer-config.json');
const SENTINEL_CFG = JSON.parse(readFileSync(join(THEME_DIR, 'mermaid', 'sentinel-colors.json'), 'utf-8'));

const CSS_VAR_MAP = {};
for (const [, entry] of Object.entries(SENTINEL_CFG.sentinelColors)) {
  CSS_VAR_MAP[entry.sentinel] = entry.mapsTo;
}

// Bump RENDERER_VERSION when post-processing logic changes. Together with the
// sentinel config and the mermaid-cli version it forms a fingerprint: when it
// differs from the one stored in the manifest, every diagram is re-rendered
// (cache files are keyed only by diagram source, so config or renderer changes
// would otherwise never propagate).
const RENDERER_VERSION = 14;
const CONCURRENCY = 2; // each mmdc call launches a headless browser

function computeFingerprint(cfg, version, mermaidVersion) {
  return createHash('sha256')
    .update(JSON.stringify(cfg))
    .update(`v${version}`)
    .update(`mmdc:${mermaidVersion}`)
    .digest('hex')
    .slice(0, 16);
}

const CONFIG_FINGERPRINT = computeFingerprint(SENTINEL_CFG, RENDERER_VERSION, getMermaidVersion());

function buildMermaidConfig() {
  const themeVariables = {};
  for (const [key, entry] of Object.entries(SENTINEL_CFG.sentinelColors)) {
    themeVariables[key] = entry.sentinel;
  }
  if (SENTINEL_CFG.xyChartThemeVariables) {
    themeVariables.xyChart = {};
    for (const [key, value] of Object.entries(SENTINEL_CFG.xyChartThemeVariables)) {
      if (key === 'plotColorPalette') {
        themeVariables.xyChart[key] = value;
      } else {
        themeVariables.xyChart[key] = SENTINEL_CFG.sentinelColors[value]?.sentinel || value;
      }
    }
  }
  return { theme: 'default', themeVariables };
}

function extractMermaidBlocks(content) {
  const blocks = [];
  // Fenced ```mermaid ... ``` / ````` ````mermaid ... ```` ````` / ~~~mermaid ...
  // (fence run of 3+, optional info attributes, up to 3 leading spaces)
  const fencedRegex = /^\s*(`{3,}|~{3,})\s*mermaid\b[^\n]*\n([\s\S]*?)^\s*\1\s*$/gm;
  let match;
  while ((match = fencedRegex.exec(content)) !== null) {
    blocks.push(match[2].trim());
  }
  // {{< mermaid >}}...{{< /mermaid >}} (with optional params)
  const shortcodeRegex = /\{\{<\s*mermaid\b[^>]*>\}\}([\s\S]*?)\{\{<\s*\/mermaid\s*>\}\}/g;
  while ((match = shortcodeRegex.exec(content)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

function parseHex(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return null;
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
}

function hexLuminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const lin = c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const [r, g, b] = rgb.map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Dark-mode companion for a user-picked color: keep the hue, drop lightness
// to a muted panel level so light text and themed lines read on top of it.
function darkVariant(hex) {
  const [r, g, b] = parseHex(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s2 = Math.min(s * 0.6, 0.55);
  const l2 = 0.27;
  const c = (1 - Math.abs(2 * l2 - 1)) * s2;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l2 - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return '#' + rgb.map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}

// User `style`/`classDef` fills are baked into the SVG as literal colors that
// never flip with the site theme. For every cluster/node whose shape carries a
// literal hex fill:
//   - swap the fill for var(--sb-c-<hex>, <original>) and emit a muted dark
//     variant of the same hue under [data-theme="dark"], so panels go dark
//     with the rest of the page instead of glaring at full brightness;
//   - pin the label to a color that contrasts with whichever fill is active.
// Light mode uses the var fallbacks and stays pixel-identical.
function themeUserColors(svg) {
  const varDefs = new Map();
  const parts = svg.split(/(?=<g class="(?:cluster|node)[\s"])/);
  const out = parts.map(function (part, i) {
    if (i === 0) return part;
    const shape = part.match(/<(?:rect|circle|ellipse|polygon|path)[^>]*style="[^"]*fill:\s*(#[0-9a-fA-F]{3,6})\b[^"]*"/);
    if (!shape) return part;
    const hex = shape[1];
    const lum = hexLuminance(hex);
    if (lum === null) return part;
    const key = hex.slice(1).toLowerCase();
    const dark = darkVariant(hex);
    varDefs.set(key, { fill: dark, label: hexLuminance(dark) > 0.4 ? '#1f2937' : '#f0f0f0' });
    const themedShape = shape[0].replace(/fill:\s*#[0-9a-fA-F]{3,6}\b/, `fill:var(--sb-c-${key}, ${hex})`);
    part = part.replace(shape[0], themedShape);
    const label = `var(--sb-cl-${key}, ${lum > 0.4 ? '#1f2937' : '#f5f5f5'})`;
    if (/<span class="nodeLabel[^"]*" style="/.test(part)) {
      return part.replace(/(<span class="nodeLabel[^"]*" style=")/, `$1color:${label} !important;`);
    }
    return part.replace(/(<span class="nodeLabel[^"]*")/, `$1 style="color:${label} !important"`);
  }).join('');
  if (!varDefs.size) return out;
  let css = '[data-theme="dark"]{';
  for (const [key, v] of varDefs) {
    css += `--sb-c-${key}:${v.fill};--sb-cl-${key}:${v.label};`;
  }
  css += '}';
  return out.replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
}

function postProcessSvg(svg, hash) {
  let result = svg;
  // mermaid-cli stamps every diagram with id="my-svg"; multiple diagrams on one
  // page then duplicate that id. Scoped re-id to the diagram hash keeps each
  // SVG self-consistent (internal url(#...) refs and CSS selectors included).
  result = result.replaceAll('my-svg', `mmd-${hash}`);
  for (const [sentinel, cssVar] of Object.entries(CSS_VAR_MAP)) {
    result = result.replaceAll(`"${sentinel}"`, `"${cssVar}"`);
    result = result.replaceAll(`:${sentinel}`, `:${cssVar}`);
    result = result.replaceAll(`: ${sentinel}`, `: ${cssVar}`);
  }
  const rules = SENTINEL_CFG.hardcodedDefaults;
  for (const rule of rules) {
    const escaped = rule.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replaceAll(escaped, rule.to);
  }
  result = themeUserColors(result);
  return injectOriginGridlines(result);
}

// Draw dashed gridlines through the origin (x=0, y=0) so the 4 quadrants
// are visible at a glance. Extracts axis positions from the rendered SVG.
function injectOriginGridlines(svg) {
  const xAxis = svg.match(/<g class="bottom-axis">([\s\S]*?)<\/g>\s*<g class="left-axis">/);
  const yAxis = svg.match(/<g class="left-axis">([\s\S]*?)<\/g>\s*<\/g>/);
  if (!xAxis || !yAxis) return svg;

  const xLabel = xAxis[1].match(/<text[^>]*transform="[^"]*translate\(([\d.]+),\s*[\d.]+\)[^"]*"[^>]*>0<\//);
  const yLabel = yAxis[1].match(/<text[^>]*transform="[^"]*translate\([\d.]+,\s*([\d.]+)\)[^"]*"[^>]*>0<\//);
  if (!xLabel || !yLabel) return svg;

  const xLine = xAxis[1].match(/d="M\s*([\d.]+),\s*[\d.]+\s*L\s*([\d.]+),\s*[\d.]+"/);
  const yLine = yAxis[1].match(/d="M\s*[\d.]+,\s*([\d.]+)\s*L\s*[\d.]+,\s*([\d.]+)"/);
  if (!xLine || !yLine) return svg;

  const x0 = parseFloat(xLabel[1]);
  const y0 = parseFloat(yLabel[1]);
  const left = parseFloat(xLine[1]);
  const right = parseFloat(xLine[2]);
  const top = parseFloat(yLine[1]);
  const bottom = parseFloat(yLine[2]);

  const html = `<g class="gridlines">
  <line x1="${left}" y1="${y0}" x2="${right}" y2="${y0}" stroke="var(--border-color)" stroke-width="1" stroke-dasharray="4,4"/>
  <line x1="${x0}" y1="${top}" x2="${x0}" y2="${bottom}" stroke="var(--border-color)" stroke-width="1" stroke-dasharray="4,4"/>
</g>`;

  return svg.replace('</g></g><g class="bottom-axis">', `</g></g>${html}<g class="bottom-axis">`);
}

function getMermaidVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(THEME_DIR, 'node_modules', '@mermaid-js', 'mermaid-cli', 'package.json'), 'utf-8'));
    return pkg.version;
  } catch {
    return 'unknown';
  }
}

// Puppeteer config to use: starts as the static file; if puppeteer's managed
// Chrome is missing, falls back to a system browser (env override respected).
let activePuppeteerConfig = PUPPETEER_CONFIG;
let TMP_DIR = null;

function findSystemBrowser() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome']) {
    try {
      const p = execSync(`command -v ${bin}`, { stdio: 'pipe' }).toString().trim();
      if (p) return p;
    } catch {}
  }
  return null;
}

function makeSystemBrowserConfig(tmpDir) {
  const browser = findSystemBrowser();
  if (!browser) return null;
  const base = JSON.parse(readFileSync(PUPPETEER_CONFIG, 'utf-8'));
  base.executablePath = browser;
  const path = join(tmpDir, `puppeteer-system-${randomUUID()}.config.json`);
  writeFileSync(path, JSON.stringify(base), 'utf-8');
  process.stdout.write(`[mermaid-cache] Puppeteer Chrome unavailable — using system browser: ${browser}\n`);
  return path;
}

async function renderWithMmdc(source, hash) {
  const tmpDir = getTmpDir();
  const unique = `${hash}-${process.pid}-${randomUUID()}`;
  const inputPath = join(tmpDir, `${unique}.mmd`);
  const outputPath = join(tmpDir, `${unique}.svg`);
  const configPath = join(tmpDir, `${unique}.config.json`);

  writeFileSync(inputPath, source, 'utf-8');
  writeFileSync(configPath, JSON.stringify(buildMermaidConfig()), 'utf-8');

  const mmdcPath = join(THEME_DIR, 'node_modules', '.bin', 'mmdc');
  const run = puppeteerCfg => execFileAsync(
    mmdcPath,
    ['-i', inputPath, '-o', outputPath, '-c', configPath, '-p', puppeteerCfg, '--backgroundColor', 'transparent'],
    { timeout: 60000 }
  );

  try {
    try {
      await run(activePuppeteerConfig);
    } catch (err) {
      const msg = String(err.stderr || err.message || '');
      if (activePuppeteerConfig === PUPPETEER_CONFIG && msg.includes('Could not find Chrome')) {
        const fallback = makeSystemBrowserConfig(tmpDir);
        if (!fallback) throw err;
        await run(fallback);
        activePuppeteerConfig = fallback;
      } else {
        throw err;
      }
    }
    return readFileSync(outputPath, 'utf-8');
  } finally {
    for (const p of [inputPath, outputPath, configPath]) {
      try { unlinkSync(p); } catch {}
    }
  }
}

async function main() {
  const startedAt = Date.now();
  try {
    process.stdout.write('[mermaid-cache] Scanning content/ for diagrams...\n');

    const diagramSet = new Map();

    for (const filePath of walkDir(CONTENT_DIR)) {
      const content = readFileSync(filePath, 'utf-8');
      for (const source of extractMermaidBlocks(content)) {
        if (!source) continue;
        const hash = createHash('sha256').update(source).digest('hex');
        if (!diagramSet.has(hash)) diagramSet.set(hash, { source, filePath });
      }
    }

    if (diagramSet.size === 0) {
      process.stdout.write('[mermaid-cache] No diagrams found.\n');
      writeManifest({}, CONFIG_FINGERPRINT);
      process.stdout.write(`[mermaid-cache] Done in ${Date.now() - startedAt}ms.\n`);
      return;
    }

    process.stdout.write(`[mermaid-cache] Found ${diagramSet.size} unique diagram(s).\n`);

    if (!existsSync(CACHE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true });
    }

    const mmdcPath = join(THEME_DIR, 'node_modules', '.bin', 'mmdc');
    if (!existsSync(mmdcPath)) {
      process.stderr.write('[mermaid-cache] ERROR: mmdc not found. Run "npm ci --prefix themes/spacecraft" first.\n');
      process.exitCode = 1;
      return;
    }

    // Cache files are keyed by diagram source only — when the sentinel config
    // or renderer changes, every cached SVG is stale and must be re-rendered.
    const prevManifest = readJsonIfExists(MANIFEST_PATH);
    const prevFingerprint = prevManifest && prevManifest.meta ? prevManifest.meta.config_fingerprint || null : null;
    const forceRender = prevFingerprint !== CONFIG_FINGERPRINT;
    if (forceRender) {
      process.stdout.write('[mermaid-cache] Config/renderer changed — re-rendering all diagrams.\n');
    }

    const pending = [];
    let cached = 0;
    for (const [hash, entry] of diagramSet) {
      if (!forceRender && existsSync(join(CACHE_DIR, `${hash}.svg`))) {
        cached++;
        continue; // cache hit short-circuits before any browser work
      }
      pending.push({ hash, ...entry });
    }

    const outcomes = await mapWithConcurrency(pending, CONCURRENCY, async ({ hash, source, filePath }) => {
      const renderStart = Date.now();
      try {
        const svg = await renderWithMmdc(source, hash);
        const processed = postProcessSvg(svg, hash);
        writeFileSync(join(CACHE_DIR, `${hash}.svg`), processed, 'utf-8');
        process.stdout.write(`[mermaid-cache] Rendered ${hash.slice(0, 12)} in ${Date.now() - renderStart}ms (${filePath}).\n`);
        return { ok: true };
      } catch (err) {
        process.stderr.write(`[mermaid-cache] ERROR: failed to render ${hash} from ${filePath}: ${err.message}\n`);
        return { ok: false };
      }
    });

    const rendered = outcomes.filter(o => o.ok).length;
    const failed = outcomes.length - rendered;

    const outputMeta = {};
    for (const [hash] of diagramSet) {
      if (existsSync(join(CACHE_DIR, `${hash}.svg`))) outputMeta[hash] = `${hash}.svg`;
    }

    // Prune cache files for diagrams that no longer exist in content/
    for (const file of readdirSync(CACHE_DIR)) {
      if (file.endsWith('.svg') && !outputMeta[file.slice(0, -4)]) {
        unlinkSync(join(CACHE_DIR, file));
        process.stdout.write(`[mermaid-cache] Pruned stale ${file}\n`);
      }
    }

    // On failures keep the previous fingerprint so the next run retries the
    // stale diagrams instead of treating them as up to date.
    writeManifest(outputMeta, failed === 0 ? CONFIG_FINGERPRINT : prevFingerprint);
    process.stdout.write(`[mermaid-cache] Done: ${rendered} rendered, ${cached} cached, ${failed} failed, ${Object.keys(outputMeta).length} total in ${Date.now() - startedAt}ms.\n`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    cleanupTmpDir();
  }
}

function getTmpDir() {
  if (!TMP_DIR) TMP_DIR = mkdtempSync(join(tmpdir(), 'spacecraft-mermaid-'));
  return TMP_DIR;
}

function cleanupTmpDir() {
  if (TMP_DIR) {
    rmSync(TMP_DIR, { recursive: true, force: true });
    TMP_DIR = null;
  }
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await mapper(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function buildManifest(diagrams, fingerprint) {
  return {
    meta: {
      mermaid_version: getMermaidVersion(),
      config_fingerprint: fingerprint || null,
      total: Object.keys(diagrams).length,
    },
    diagrams,
  };
}

function writeManifest(diagrams, fingerprint) {
  writeJsonAtomic(MANIFEST_PATH, buildManifest(diagrams, fingerprint));
  process.stdout.write(`[mermaid-cache] Manifest written: ${MANIFEST_PATH}\n`);
}

export {
  extractMermaidBlocks, walkDir, buildMermaidConfig, postProcessSvg, parseHex, hexLuminance,
  darkVariant, themeUserColors, injectOriginGridlines,
  computeFingerprint, buildManifest, CONFIG_FINGERPRINT, RENDERER_VERSION,
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    process.stderr.write(`[mermaid-cache] ERROR: ${err.stack}\n`);
    process.exit(1);
  });
}
