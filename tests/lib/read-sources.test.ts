import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

import readSources from '../../dist/lib/read-sources.js';

function sourceMap(
  sources: string[],
  contents: Array<string | null>
): string {
  return JSON.stringify({
    version: 3,
    sources,
    names: [],
    mappings: '',
    sourcesContent: contents
  });
}

test('reads CSS sources and their paths', async () => {
  const input = fs.readFileSync('tests/fixtures/stretchy-inline.css.map', 'utf8');
  const output = await readSources(input, { verbose: true });
  assert.deepEqual(Object.keys(output), ['stretchy.scss', '_svg.scss']);
});

test('reads embedded JavaScript sources', async () => {
  const input = fs.readFileSync('tests/fixtures/stretchy-with-sources.min.js.map', 'utf8');
  assert.deepEqual(Object.keys(await readSources(input)), ['stretchy.js']);
});

test('preserves source folder structure safely', async () => {
  const input = fs.readFileSync('tests/fixtures/preserve-folder-structure.min.js.map', 'utf8');
  const output = await readSources(input, { preserve: true });
  assert.ok(Object.hasOwn(
    output,
    `webpack${process.platform === 'win32' ? '\\' : '/'}my-webpack-project${process.platform === 'win32' ? '\\' : '/'}classes${process.platform === 'win32' ? '\\' : '/'}person.js`
  ));
});

test('ignores unsafe POSIX and Windows source paths', async () => {
  const output = await readSources(sourceMap(
    ['../outside.js', '..\\outside-two.js', 'C:\\outside-three.js', '/outside-four.js'],
    ['one', 'two', 'three', 'four']
  ), { preserve: true, verbose: true });
  assert.deepEqual(output, {});
});

test('disambiguates output filename collisions', async () => {
  const output = await readSources(sourceMap(
    ['one/shared.js', 'two\\shared.js', 'three/shared.js'],
    ['one', 'two', 'three']
  ));
  assert.deepEqual(output, {
    'shared.js': 'one',
    'shared-2.js': 'two',
    'shared-3.js': 'three'
  });
});

test('omits sources with no embedded content', async () => {
  const output = await readSources(sourceMap(['missing.js'], [null]), { verbose: true });
  assert.deepEqual(output, {});
});

test('normalizes webpack URLs and strips query strings', async () => {
  const output = await readSources(sourceMap(
    ['webpack://app/src/index.ts?abc=1', 'webpack://app/src/other.ts#fragment'],
    ['index', 'other']
  ), { preserve: true });
  assert.deepEqual(Object.keys(output), [
    ['webpack', 'app', 'src', 'index.ts'].join(process.platform === 'win32' ? '\\' : '/'),
    ['webpack', 'app', 'src', 'other.ts'].join(process.platform === 'win32' ? '\\' : '/')
  ]);
});
