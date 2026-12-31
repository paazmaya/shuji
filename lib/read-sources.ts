/**
 * shuji (周氏)
 * https://github.com/paazmaya/shuji
 *
 * Reverse engineering JavaScript and CSS sources from sourcemaps
 *
 * Copyright (c) Juga Paazmaya <paazmaya@yahoo.com> (https://paazmaya.fi)
 * Licensed under the MIT license
 */

import path from 'node:path';

import { SourceMapConsumer } from 'source-map';

import { safeSourcePath } from './safe-path.js';

export interface ReadSourcesOptions {
  verbose?: boolean;
  preserve?: boolean;
}

export default async function readSources(
  input: string,
  options: ReadSourcesOptions = {}
): Promise<Record<string, string>> {
  const consumer = await new SourceMapConsumer(input);

  try {
    const map: Record<string, string> = {};

    if (options.verbose) {
      console[consumer.hasContentsOfAllSources() ? 'info' : 'warn'](
        consumer.hasContentsOfAllSources() ?
          'All sources were included in the sourcemap' :
          'Not all sources were included in the sourcemap'
      );
    }

    for (const source of consumer.sources) {
      const safePath = safeSourcePath(source);
      const fileName = safePath === undefined ?
        undefined :
        (options.preserve ? safePath : path.basename(safePath));

      if (fileName === undefined) {
        if (options.verbose) {
          console.warn(`Skipping unsafe source path "${source}"`);
        }
        continue;
      }

      if (options.verbose) {
        console.log(`source "${source}"`);
        console.log(`output "${fileName}"`);
      }

      const contents = consumer.sourceContentFor(source, true);
      if (contents === null) {
        if (options.verbose) {
          console.warn('Not exported');
        }
        continue;
      }

      if (Object.hasOwn(map, fileName)) {
        let collision = 2;
        const extension = path.extname(fileName);
        const base = extension === '' ?
          fileName :
          fileName.slice(0, -extension.length);
        while (Object.hasOwn(map, `${base}-${collision}${extension}`)) {
          collision += 1;
        }
        map[`${base}-${collision}${extension}`] = contents;
      }
      else {
        map[fileName] = contents;
      }
    }

    return map;
  }
  finally {
    consumer.destroy();
  }
}
