/**
 * shuji (周氏)
 * https://github.com/paazmaya/shuji
 *
 * Reverse engineering JavaScript and CSS sources from sourcemaps
 *
 * Copyright (c) Juga Paazmaya <paazmaya@yahoo.com> (https://paazmaya.fi)
 * Licensed under the MIT license
 */

import fs from 'node:fs';
import tape from 'tape';

import shuji from '../index.js';

tape('function is exported', (test) => {
  test.plan(1);

  test.equal(typeof shuji, 'function');
});

tape('returns no sources when no source map can be found', async (test) => {
  test.plan(1);

  test.deepEqual(await shuji('LICENSE', { verbose: false }), []);
});

tape('returns no sources for an empty source map', async (test) => {
  test.plan(1);

  fs.mkdirSync('tmp', { recursive: true });
  const filepath = 'tmp/empty-sources.js.map';
  fs.writeFileSync(filepath, JSON.stringify({
    version: 3,
    sources: [],
    names: [],
    mappings: ''
  }));

  test.deepEqual(await shuji(filepath, { verbose: false }), []);
});
