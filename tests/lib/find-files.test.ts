import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

import findFiles from '../../dist/lib/find-files.js';

test('finds map files recursively', () => {
  assert.equal(findFiles('tests/fixtures', /\.map$/u).length, 6);
});

test('finds JavaScript files with a stateful matcher', () => {
  assert.equal(findFiles('tests/fixtures', /\.min\.js$/gu).length, 3);
});

test('returns no files for a missing path', () => {
  assert.deepEqual(findFiles('not even existing', /.*/u), []);
});

test('ignores files that do not match', () => {
  assert.deepEqual(findFiles('LICENSE', /\.js$/u), []);
});

test('returns an existing matching file', () => {
  const filename = `tmp/find-files-${process.pid}.map`;
  fs.mkdirSync('tmp', { recursive: true });
  fs.writeFileSync(filename, '');
  assert.deepEqual(findFiles(filename, /\.map$/u), [filename]);
});
