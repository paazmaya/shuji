/**
 * shuji (周氏)
 * https://github.com/paazmaya/shuji
 *
 * Reverse engineering JavaScript and CSS sources from sourcemaps
 *
 * Copyright (c) Juga Paazmaya <paazmaya@yahoo.com> (https://paazmaya.fi)
 * Licensed under the MIT license
 */

import findMap from './lib/find-map.js';
import readSources, {
  type ReadSourcesOptions
} from './lib/read-sources.js';

export type ShujiOptions = ReadSourcesOptions;
export type SourceFile = [filename: string, content: string];

export default async function shuji(
  inputFilepath: string,
  options: ShujiOptions = {}
): Promise<SourceFile[]> {
  const verbose = options.verbose === true;

  if (verbose) {
    console.log(`Processing file "${inputFilepath}"`);
  }

  const input = findMap(inputFilepath, { verbose });
  if (!input) {
    console.error(`Could not find sourceMap from "${inputFilepath}"`);
    return [];
  }

  const output = await readSources(input, {
    verbose,
    preserve: options.preserve === true
  });
  const sourceFiles = Object.entries(output);

  if (sourceFiles.length === 0) {
    console.error(`Could not get any sources for "${inputFilepath}"`);
  }

  return sourceFiles;
}
