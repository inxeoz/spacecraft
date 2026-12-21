import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG_FINGERPRINT,
  RENDERER_VERSION,
  buildManifest,
  buildMermaidConfig,
  computeFingerprint,
  darkVariant,
  extractMermaidBlocks,
  hexLuminance,
  postProcessSvg,
  themeUserColors,
} from './render-mermaid-cache.mjs';

test('extracts fenced, tilde-fenced, and shortcode mermaid blocks', () => {
  const md = [
    '```mermaid',
    'graph TD; A-->B;',
    '```',
    '',
    '~~~mermaid',
    'flowchart LR; X-->Y;',
    '~~~',
    '',
    '{{< mermaid theme="neutral" >}}',
    'sequenceDiagram',
    ' A->>B: hi',
    '{{< /mermaid >}}',
    '',
    '```js',
    'const mermaid = 1;',
    '```',
  ].join('\n');
  assert.deepEqual(extractMermaidBlocks(md), [
    'graph TD; A-->B;',
    'flowchart LR; X-->Y;',
    'sequenceDiagram\n A->>B: hi',
  ]);
});

test('post-processing re-ids the SVG and maps sentinel colors to CSS vars', () => {
  const svg = '<svg id="my-svg"><style>fill:#0F1E2D;stroke:#333333</style><path fill="#1F2E3D"/></svg>';
  const out = postProcessSvg(svg, 'deadbeef');
  assert.ok(out.includes('id="mmd-deadbeef"'), 'scoped id replaces my-svg');
  assert.ok(out.includes('fill:var(--surface-color)'), 'sentinel mapped to CSS var');
  assert.ok(out.includes('stroke:var(--link-color)'), 'hardcoded default mapped');
  assert.ok(out.includes('fill="var(--text-color)"'), 'quoted sentinel mapped');
  assert.ok(!out.includes('my-svg'));
  assert.ok(!out.includes('--chart-line'), 'chart palette comes from color-schemes.css, not the SVG');
});

test('user colors get a themed dark variant and contrasting label', () => {
  const svg = '<svg><g class="node"><rect style="fill:#ff0000"/><span class="nodeLabel">X</span></g></svg>';
  const out = themeUserColors(svg);
  assert.match(out, /fill:var\(--sb-c-ff0000, #ff0000\)/);
  assert.match(out, /--sb-c-ff0000:#[0-9a-f]{6}/, 'a darker variant is defined');
  assert.match(out, /color:var\(--sb-cl-ff0000, #f5f5f5\)/);
  assert.ok(hexLuminance('#ffffff') > hexLuminance('#000000'));
  assert.equal(hexLuminance('not-a-color'), null);
  assert.match(darkVariant('#ffff00'), /^#[0-9a-f]{6}$/);
});

test('mermaid config uses the sentinel palette and chart-line values once', () => {
  const cfg = buildMermaidConfig();
  assert.equal(cfg.theme, 'default');
  assert.equal(cfg.themeVariables.primaryColor, '#0F1E2D');
  assert.equal(cfg.themeVariables.xychartLine1, '#0A1929');
  assert.equal(cfg.themeVariables.xyChart.plotColorPalette, '#0A1929, #1B2D3F, #2C4A5E');
});

test('fingerprint changes with config, renderer version, and mermaid version', () => {
  const cfg = { a: 1 };
  const base = computeFingerprint(cfg, 1, '11.0.0');
  assert.match(base, /^[0-9a-f]{16}$/);
  assert.equal(base, computeFingerprint(cfg, 1, '11.0.0'));
  assert.notEqual(base, computeFingerprint({ a: 2 }, 1, '11.0.0'));
  assert.notEqual(base, computeFingerprint(cfg, 2, '11.0.0'));
  assert.notEqual(base, computeFingerprint(cfg, 1, '12.0.0'));
  assert.ok(RENDERER_VERSION >= 14);
  assert.match(CONFIG_FINGERPRINT, /^[0-9a-f]{16}$/);
});

test('manifest is deterministic and has no generated_at timestamp', () => {
  const diagrams = { abc: 'abc.svg' };
  const manifest = buildManifest(diagrams, 'fingerprint');
  assert.deepEqual(Object.keys(manifest.meta).sort(), [
    'config_fingerprint',
    'mermaid_version',
    'total',
  ]);
  assert.ok(!('generated_at' in manifest.meta));
  assert.deepEqual(buildManifest(diagrams, 'fingerprint'), manifest);
  assert.equal(buildManifest({}, null).meta.config_fingerprint, null);
  assert.equal(manifest.meta.total, 1);
});
