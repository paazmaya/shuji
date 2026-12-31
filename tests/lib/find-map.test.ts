import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

import findMap from '../../dist/lib/find-map.js';

const temporaryDirectory = `tmp/find-map-${process.pid}-${Date.now()}`;
fs.mkdirSync(temporaryDirectory, { recursive: true });

test('rejects files that are neither code nor maps', () => {
  assert.equal(findMap('LICENSE', { verbose: true }), false);
});

test('reads inline base64 JavaScript maps', () => {
  const content = findMap('tests/fixtures/stretchy-inline-sources.min.js');
  assert.equal(content !== false, true);
  assert.equal(JSON.parse(content || '').version, 3);
});

test('reads inline CSS maps', () => {
  const content = findMap('tests/fixtures/stretchy-inline.css');
  assert.equal(content !== false, true);
  assert.deepEqual(JSON.parse(content || '').sources, ['stretchy.scss', '_svg.scss']);
});

test('returns external map files unchanged', () => {
  const content = findMap('tests/fixtures/stretchy-with-sources.min.js.map');
  assert.equal(content !== false, true);
  assert.equal(JSON.parse(content || '').sources[0], 'stretchy.js');
});

test('follows an external map reference from code', () => {
  const content = findMap('tests/fixtures/stretchy.min.js', { verbose: true });
  assert.equal(content !== false, true);
  assert.equal(JSON.parse(content || '').version, 3);
});

test('returns false for a missing external map', () => {
  const codePath = `${temporaryDirectory}/missing-map.js`;
  fs.writeFileSync(codePath, '//# sourceMappingURL=missing.js.map\n');
  assert.equal(findMap(codePath, { verbose: true }), false);
});

test('decodes URL encoded inline maps', () => {
  const raw = encodeURIComponent(JSON.stringify({
    version: 3,
    sources: ['encoded.js'],
    names: [],
    mappings: '',
    sourcesContent: ['encoded']
  }));
  const codePath = `${temporaryDirectory}/encoded.js`;
  fs.writeFileSync(codePath, `//# sourceMappingURL=data:application/json,${raw}\n`);
  assert.equal(JSON.parse(findMap(codePath, { verbose: true }) || '').sources[0], 'encoded.js');
});

test('supports block-style external CSS map comments', () => {
  const mapPath = `${temporaryDirectory}/external.css.map`;
  const codePath = `${temporaryDirectory}/external.css`;
  fs.writeFileSync(mapPath, '{"version":3,"sources":[],"names":[],"mappings":""}');
  fs.writeFileSync(codePath, '/*# sourceMappingURL=external.css.map */\n');
  assert.equal(JSON.parse(findMap(codePath) || '').version, 3);
});

test('returns false for code without a source map reference', () => {
  const codePath = `${temporaryDirectory}/plain.js`;
  fs.writeFileSync(codePath, 'console.log("plain");\n');
  assert.equal(findMap(codePath), false);
});
