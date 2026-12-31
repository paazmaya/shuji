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

export default function findFiles(filepath: string, matcher: RegExp): string[] {
  let stat: fs.Stats;

  try {
    stat = fs.statSync(filepath);
  }
  catch {
    console.error(`Filepath "${filepath}" could not be read`);
    return [];
  }

  if (stat.isDirectory()) {
    const files: string[] = [];
    for (const item of fs.readdirSync(filepath)) {
      files.push(...findFiles(path.join(filepath, item), matcher));
    }
    return files;
  }

  matcher.lastIndex = 0;
  return stat.isFile() && matcher.test(filepath) ? [filepath] : [];
}
