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
import path from 'node:path';

import { safeSourcePath } from './safe-path.js';

export interface WriteSourcesOptions {
  verbose?: boolean;
}

export function toExtendedPath(
  filePath: string,
  platform: NodeJS.Platform = process.platform
): string {
  if (platform === 'win32' && filePath.length >= 260 &&
      !filePath.startsWith('\\\\?\\')) {
    const resolved = path.win32.resolve(filePath);
    return resolved.startsWith('\\\\?\\') ? resolved : `\\\\?\\${resolved}`;
  }
  return filePath;
}

function reportError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function writeSources(
  filename: string,
  content: string,
  outdir: string,
  options: WriteSourcesOptions = {}
): boolean {
  const safeFilename = safeSourcePath(filename);
  if (safeFilename === undefined) {
    console.error(`Skipping unsafe path "${filename}"`);
    return false;
  }

  const outputFilepath = path.join(outdir, safeFilename);
  if (options.verbose) {
    console.log(`Writing to file "${outputFilepath}"`);
  }

  try {
    fs.mkdirSync(toExtendedPath(path.dirname(outputFilepath)), { recursive: true });
    fs.writeFileSync(
      toExtendedPath(outputFilepath),
      content,
      { encoding: 'utf8', flag: 'wx' }
    );
    return true;
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      console.error(`File "${outputFilepath}" already exists, skipping!`);
    }
    else {
      console.error(`Error while trying to write file "${outputFilepath}"`);
      console.error(reportError(error));
    }
    return false;
  }
}
