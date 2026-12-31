import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

import shuji from '../dist/index.js';

const temporaryDirectory = `tmp/index-${process.pid}-${Date.now()}`;
fs.mkdirSync(temporaryDirectory, { recursive: true });

test('exports the default function', () => {
  assert.equal(typeof shuji, 'function');
});

test('returns no sources when no source map can be found', async () => {
  assert.deepEqual(await shuji('LICENSE'), []);
});

test('returns no sources for an empty source map', async () => {
  const filepath = `${temporaryDirectory}/empty-sources.js.map`;
  fs.writeFileSync(filepath, JSON.stringify({
    version: 3,
    sources: [],
    names: [],
    mappings: ''
  }));

  assert.deepEqual(await shuji(filepath), []);
});

test('normalizes omitted boolean options', async () => {
  const output = await shuji('tests/fixtures/stretchy-with-sources.min.js.map', {
    preserve: false
  });
  assert.deepEqual(output.map(([filename]) => filename), ['stretchy.js']);
});

test('does not print source debugging unless verbose', async () => {
  const messages: unknown[][] = [];
  const originalLog = console.log;
  console.log = (...items: unknown[]) => messages.push(items);
  try {
    await shuji('tests/fixtures/stretchy-with-sources.min.js.map');
  }
  finally {
    console.log = originalLog;
  }
  assert.equal(messages.length, 0);
});
