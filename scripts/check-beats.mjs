#!/usr/bin/env node
// Checks Beat source rules in content/**/*.md. A Beat is a Hugo shortcode
// block that holds one step of a story. Dependency-free and ESM.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(__dirname, '..');
const CONTENT_DIR = join(SITE_ROOT, 'content');
const STATIC_DIR = join(SITE_ROOT, 'static');

const WRAPPER_PARAMS = new Set(['id', 'presentation', 'side']);
const BEAT_PARAMS = new Set(['id', 'media', 'poster', 'matte', 'title']);
const VIDEO_RE = /\.(mp4|webm|mov)([?#].*)?$/i;
const TAG_RE = /\{\{\s*<\s*(\/?)\s*(beats|beat)\b([^>]*?)\s*>\s*\}\}/g;
const PARAM_RE = /([A-Za-z][A-Za-z0-9_-]*)\s*=\s*"([^"]*)"|([A-Za-z][A-Za-z0-9_-]*)/g;

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text[i] === '\n') line += 1;
  return line;
}

function parseParams(raw) {
  const params = Object.create(null);
  PARAM_RE.lastIndex = 0;
  let m;
  while ((m = PARAM_RE.exec(raw)) !== null) {
    params[m[1] !== undefined ? m[1] : m[3]] = m[1] !== undefined ? m[2] : '';
  }
  return params;
}

function checkPath(value, label, staticDir, line, beat, addError) {
  if (!/^(\/|https?:\/\/)/.test(value)) {
    addError(line, beat, `${label} must start with /, http://, or https://`);
    return false;
  }
  if (value.startsWith('/')) {
    const relPath = value.replace(/^\/+/, '').split(/[?#]/, 1)[0];
    if (!existsSync(join(staticDir, relPath))) {
      addError(line, beat, `local ${label} file not found: ${value}`);
      return false;
    }
  }
  return true;
}

export function parseBeats(markdown, filePath, staticDir) {
  const beats = [];
  const errors = [];
  const addError = (line, beat, message) => {
    errors.push({ file: filePath, line, beat: beat || '', message });
  };

  const wrappers = [];
  let openBeat = null;
  let m;
  TAG_RE.lastIndex = 0;

  while ((m = TAG_RE.exec(markdown)) !== null) {
    const isClose = m[1] === '/';
    const name = m[2];
    const line = lineAt(markdown, m.index);
    const params = parseParams(m[3]);
    const id = typeof params.id === 'string' ? params.id : '';

    if (isClose && Object.keys(params).length) {
      addError(line, name === 'beat' ? id : '', `unexpected parameters on closing ${name} tag`);
    } else if (!isClose) {
      const allowed = name === 'beats' ? WRAPPER_PARAMS : BEAT_PARAMS;
      for (const key of Object.keys(params)) {
        if (!allowed.has(key)) {
          addError(line, name === 'beat' ? id : '', `unknown parameter "${key}" on ${name} shortcode`);
        }
      }
      if (name === 'beats' && Object.hasOwn(params, 'side') && !['left', 'right'].includes(params.side)) {
        addError(line, '', 'side must be left or right');
      }
    }

    if (name === 'beats') {
      if (isClose) {
        if (wrappers.length) wrappers.pop();
        else addError(line, '', 'unmatched closing beats tag');
      } else {
        wrappers.push({ line });
      }
      continue;
    }

    if (isClose) {
      if (openBeat) openBeat = null;
      else addError(line, '', 'unmatched closing beat tag');
      continue;
    }

    const record = { file: filePath, line, id, media: params.media || '', poster: params.poster || '' };
    beats.push(record);

    if (!wrappers.length) addError(line, id, 'beat is outside a beats wrapper');
    if (openBeat) addError(openBeat.line, openBeat.id, 'missing closing /beat tag');
    openBeat = record;

    if (!id) addError(line, '', 'missing beat id');
    else if (!/^[A-Za-z0-9-]+$/.test(id)) addError(line, id, 'id must use only letters, digits, and hyphens');

    if (!record.media) addError(line, id, 'missing media value');
    else checkPath(record.media, 'media', staticDir, line, id, addError);

    if (Object.hasOwn(params, 'poster')) {
      checkPath(record.poster, 'poster', staticDir, line, id, addError);
    }
    if (VIDEO_RE.test(record.media) && !record.poster) {
      addError(line, id, 'video media requires a poster');
    }
  }

  for (const wrapper of wrappers) addError(wrapper.line, '', 'unmatched opening beats tag');
  if (openBeat) addError(openBeat.line, openBeat.id, 'missing closing /beat tag');

  return { beats, errors };
}

export function findDuplicateIds(beats) {
  const seen = new Set();
  const errors = [];
  for (const beat of beats) {
    const id = beat && beat.id;
    if (!id) continue;
    if (seen.has(id)) {
      errors.push({ file: beat.file || '', line: beat.line, beat: id, message: 'duplicate beat id' });
    } else {
      seen.add(id);
    }
  }
  return errors;
}

export function formatError(error) {
  const beat = error.beat ? ` beat "${error.beat}":` : '';
  return `${error.file}:${error.line}:${beat} ${error.message}`;
}

function* walkMarkdown(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walkMarkdown(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) yield full;
  }
}

export function main() {
  const beats = [];
  const errors = [];
  let fileCount = 0;

  for (const file of walkMarkdown(CONTENT_DIR)) {
    fileCount += 1;
    const result = parseBeats(readFileSync(file, 'utf8'), relative(SITE_ROOT, file), STATIC_DIR);
    beats.push(...result.beats);
    errors.push(...result.errors);
  }
  errors.push(...findDuplicateIds(beats));

  if (errors.length) {
    for (const error of errors) process.stderr.write(`${formatError(error)}\n`);
    return 1;
  }
  process.stdout.write(
    `[check-beats] OK: ${fileCount} markdown file(s), ${beats.length} beat(s) passed.\n`
  );
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
