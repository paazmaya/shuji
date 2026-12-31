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

const MATCH_MAP = /\.map$/iu;
const MATCH_CODE = /\.(js|css)$/iu;
const FIND_SOURCE_FILE = /[/][/*]#\s*sourceMappingURL=([^\s*]+)/iu;
const FIND_SOURCE_BASE64 = /[/][/*]?#\s*sourceMappingURL=data:[^;,]+(?:;charset=[^;,]+)?;base64,([A-Za-z0-9+/=]+)/iu;
const FIND_SOURCE_UENC = /[/][/*]?#\s*sourceMappingURL=data:[^,]*,([^\s]+)/iu;

export interface FindMapOptions {
  verbose?: boolean;
}

function reportError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function findMap(
  filepath: string,
  options: FindMapOptions = {}
): string | false {
  const input = fs.readFileSync(filepath, 'utf8');

  if (MATCH_MAP.test(filepath)) {
    return input;
  }

  if (!MATCH_CODE.test(filepath)) {
    if (options.verbose) {
      console.error(`Input file "${filepath}" was not a map nor a code file`);
    }
    return false;
  }

  const base64Match = FIND_SOURCE_BASE64.exec(input);
  if (base64Match?.[1]) {
    if (options.verbose) {
      console.log(`Input file "${filepath}" contains Base64 of ${base64Match[1].length} length`);
    }
    return Buffer.from(base64Match[1], 'base64').toString('utf8');
  }

  const encodedMatch = FIND_SOURCE_UENC.exec(input);
  if (encodedMatch?.[1]) {
    if (options.verbose) {
      console.log(`Input file "${filepath}" contains URL encoded of ${encodedMatch[1].length} length`);
    }
    return decodeURIComponent(encodedMatch[1]);
  }

  const fileMatch = FIND_SOURCE_FILE.exec(input);
  if (fileMatch?.[1]) {
    const mapPath = fileMatch[1];
    if (options.verbose) {
      console.log(`Input file "${filepath}" points to "${mapPath}"`);
    }

    const mapFile = path.resolve(path.dirname(filepath), decodeURI(mapPath));
    try {
      fs.statSync(mapFile);
      return fs.readFileSync(mapFile, 'utf8');
    }
    catch (error) {
      console.error(`Could not access "${mapFile}"`);
      console.error(reportError(error));
      return false;
    }
  }

  return false;
}
