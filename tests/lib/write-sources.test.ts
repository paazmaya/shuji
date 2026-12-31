import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

import writeSources, { toExtendedPath } from '../../dist/lib/write-sources.js';

const temporaryDirectory = `tmp/write-sources-${process.pid}-${Date.now()}`;
fs.mkdirSync(temporaryDirectory, { recursive: true });

test('writes a source and creates its folder', () => {
  const outdir = `${temporaryDirectory}/created`;
  assert.equal(writeSources('nested/source.js', 'source', outdir), true);
  assert.equal(fs.readFileSync(`${outdir}/nested/source.js`, 'utf8'), 'source');
});

test('strips query strings from output filenames', () => {
  const outdir = `${temporaryDirectory}/query`;
  assert.equal(writeSources('source.js?hash', 'source', outdir), true);
  assert.ok(fs.existsSync(`${outdir}/source.js`));
});

test('skips POSIX, Windows, drive, and UNC traversal paths', () => {
  const outdir = `${temporaryDirectory}/unsafe`;
  for (const filename of [
    '../../outside.js',
    '..\\..\\outside.js',
    'C:\\outside.js',
    '\\\\server\\share\\outside.js',
    '/outside.js'
  ]) {
    assert.equal(writeSources(filename, 'bad', outdir), false);
  }
  assert.equal(fs.existsSync('outside.js'), false);
});

test('does not overwrite an existing output collision', () => {
  const outdir = `${temporaryDirectory}/collision`;
  assert.equal(writeSources('existing.js', 'first', outdir), true);
  assert.equal(writeSources('existing.js', 'second', outdir), false);
  assert.equal(fs.readFileSync(path.join(outdir, 'existing.js'), 'utf8'), 'first');
});

test('reports filesystem write failures', () => {
  const original = fs.writeFileSync;
  const messages: unknown[][] = [];
  const originalError = console.error;
  fs.writeFileSync = (() => {
    throw new Error('simulated write failure');
  }) as typeof fs.writeFileSync;
  console.error = (...items: unknown[]) => messages.push(items);
  try {
    assert.equal(writeSources('failed.js', 'content', `${temporaryDirectory}/failure`), false);
  }
  finally {
    fs.writeFileSync = original;
    console.error = originalError;
  }
  assert.ok(messages.flat().includes('simulated write failure'));
});

test('rejects a source that normalizes to no path', () => {
  assert.equal(writeSources('.?query', 'content', `${temporaryDirectory}/empty`), false);
});

test('creates extended Windows paths for long native paths', () => {
  const longPath = `C:\\${'a'.repeat(270)}`;
  const extended = toExtendedPath(longPath, 'win32');
  assert.ok(extended.startsWith('\\\\?\\'));
  assert.equal(toExtendedPath(extended, 'win32'), extended);
  assert.equal(toExtendedPath(longPath, 'linux'), longPath);
});
