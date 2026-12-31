import path from 'node:path';

const QUERY_OR_FRAGMENT = /[?#].*$/u;
const UNSAFE_FILENAME_CHARS = /[<>:"|?*]/gu;

export function safeSourcePath(filename: string): string | undefined {
  let normalized = filename.trim().replace(QUERY_OR_FRAGMENT, '').replaceAll('\\', '/');

  if (/^[A-Za-z]:\//u.test(normalized) || normalized.startsWith('//') || normalized.startsWith('/')) {
    return undefined;
  }

  normalized = normalized
    .replace(/^([A-Za-z][A-Za-z0-9+.-]*):\/\//u, '$1/')
    .replace(UNSAFE_FILENAME_CHARS, '')
    .split('')
    .filter((character) => character.codePointAt(0)! >= 32)
    .join('');

  const parts: string[] = [];
  for (const part of normalized.split('/')) {
    if (part === '' || part === '.') {
      continue;
    }
    if (part === '..') {
      return undefined;
    }
    parts.push(part);
  }

  return parts.length > 0 ? parts.join(path.sep) : undefined;
}
