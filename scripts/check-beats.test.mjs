import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { findDuplicateIds, formatError, parseBeats } from './check-beats.mjs';

const FILE = 'content/posts/demo.md';

function withStatic(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'check-beats-test-'));
  try {
    for (const rel of files) {
      const target = join(dir, rel);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, 'media');
    }
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('valid wrapper with two beats passes', () => {
  withStatic(['media/first.webp', 'media/second.webp'], staticDir => {
    const markdown = `{{< beats id="demo" >}}

{{< beat id="first" media="/media/first.webp" title="First" >}}

First paragraph.

{{< /beat >}}

{{< beat id="second" media="/media/second.webp" >}}

Second paragraph.

{{< /beat >}}

{{< /beats >}}
`;
    const result = parseBeats(markdown, FILE, staticDir);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.beats.map(beat => beat.id), ['first', 'second']);
    assert.deepEqual(result.beats.map(beat => beat.line), [3, 9]);
  });
});

test('beat outside a wrapper fails', () => {
  withStatic(['media/first.webp'], staticDir => {
    const markdown = '{{< beat id="first" media="/media/first.webp" >}}\ntext\n{{< /beat >}}\n';
    const { errors, beats } = parseBeats(markdown, FILE, staticDir);
    assert.equal(beats.length, 1);
    assert.ok(errors.some(error => /outside a beats wrapper/.test(error.message)));
  });
});

test('missing id fails', () => {
  withStatic(['media/first.webp'], staticDir => {
    const markdown = '{{< beats >}}\n{{< beat media="/media/first.webp" >}}\n{{< /beat >}}\n{{< /beats >}}\n';
    const { errors } = parseBeats(markdown, FILE, staticDir);
    assert.ok(errors.some(error => /missing beat id/.test(error.message) && error.beat === ''));
  });
});

test('missing media value fails', () => {
  withStatic([], staticDir => {
    const markdown = '{{< beats >}}\n{{< beat id="first" media >}}\n{{< /beat >}}\n{{< /beats >}}\n';
    const { errors } = parseBeats(markdown, FILE, staticDir);
    assert.ok(errors.some(error => /missing media value/.test(error.message) && error.beat === 'first'));
  });
});

test('duplicate id fails', () => {
  withStatic(['media/first.webp'], staticDir => {
    const markdown = `{{< beats >}}
{{< beat id="first" media="/media/first.webp" >}}{{< /beat >}}
{{< beat id="first" media="/media/first.webp" >}}{{< /beat >}}
{{< /beats >}}
`;
    const { beats } = parseBeats(markdown, FILE, staticDir);
    const errors = findDuplicateIds(beats);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].beat, 'first');
    assert.equal(errors[0].line, 3);
    assert.equal(errors[0].file, FILE);
  });
});

test('missing local media file fails', () => {
  withStatic([], staticDir => {
    const markdown = '{{< beats >}}\n{{< beat id="first" media="/media/missing.webp" >}}\n{{< /beat >}}\n{{< /beats >}}\n';
    const { errors } = parseBeats(markdown, FILE, staticDir);
    assert.ok(errors.some(error => /local media file not found/.test(error.message)));
  });
});

test('video without a poster fails', () => {
  withStatic(['media/clip.mp4'], staticDir => {
    const markdown = '{{< beats >}}\n{{< beat id="clip" media="/media/clip.mp4" >}}\n{{< /beat >}}\n{{< /beats >}}\n';
    const { errors } = parseBeats(markdown, FILE, staticDir);
    assert.ok(errors.some(error => /video media requires a poster/.test(error.message)));
  });
});

test('unknown parameter fails', () => {
  withStatic(['media/first.webp'], staticDir => {
    const markdown = `{{< beats foo="bar" >}}
{{< beat id="first" media="/media/first.webp" posters="/media/first.webp" >}}
{{< /beat >}}
{{< /beats >}}
`;
    const { errors } = parseBeats(markdown, FILE, staticDir);
    assert.ok(errors.some(error => /unknown parameter "foo" on beats shortcode/.test(error.message)));
    assert.ok(errors.some(error => /unknown parameter "posters" on beat shortcode/.test(error.message)));
  });
});

test('presentation="false" passes and other values pass', () => {
  withStatic(['media/first.webp'], staticDir => {
    for (const value of ['false', 'true', 'off']) {
      const markdown = `{{< beats presentation="${value}" >}}\n{{< beat id="first" media="/media/first.webp" >}}\n{{< /beat >}}\n{{< /beats >}}\n`;
      assert.deepEqual(parseBeats(markdown, FILE, staticDir).errors, []);
    }
  });
});

test('side="right" passes and an invalid side fails', () => {
  withStatic(['media/first.webp'], staticDir => {
    const body = '{{< beat id="first" media="/media/first.webp" >}}\n{{< /beat >}}';
    const good = `{{< beats side="right" >}}\n${body}\n{{< /beats >}}\n`;
    assert.deepEqual(parseBeats(good, FILE, staticDir).errors, []);
    const bad = `{{< beats side="middle" >}}\n${body}\n{{< /beats >}}\n`;
    const { errors } = parseBeats(bad, FILE, staticDir);
    assert.ok(errors.some(error => /side must be left or right/.test(error.message)));
  });
});

test('GIF media needs no poster and accepts a still poster', () => {
  withStatic(['media/loop.gif', 'media/loop-poster.jpg'], staticDir => {
    for (const poster of ['', ' poster="/media/loop-poster.jpg"']) {
      const markdown = `{{< beats >}}\n{{< beat id="loop" media="/media/loop.gif"${poster} >}}\n{{< /beat >}}\n{{< /beats >}}\n`;
      assert.deepEqual(parseBeats(markdown, FILE, staticDir).errors, []);
    }
  });
});

test('formatError uses the beat id when present', () => {
  assert.equal(
    formatError({ file: FILE, line: 4, beat: 'first', message: 'duplicate beat id' }),
    `${FILE}:4: beat "first": duplicate beat id`
  );
  assert.equal(
    formatError({ file: FILE, line: 1, beat: '', message: 'unmatched closing beats tag' }),
    `${FILE}:1: unmatched closing beats tag`
  );
});
