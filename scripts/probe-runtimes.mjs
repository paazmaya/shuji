import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const runtime = process.argv[2];
const output = path.join(root, '.runtime-probe');

if (!['node', 'bun', 'deno'].includes(runtime)) {
  throw new Error('Pass node, bun, or deno as the runtime to probe');
}

const binary = runtime === 'deno'
  ? process.env.DENO_BINARY || 'deno'
  : runtime;

const execute = (mode, args) => {
  const runtimeArgs = runtime === 'deno'
    ? mode === 'eval'
      ? ['eval', '--allow-read', '--allow-write', ...args]
      : ['run', '--allow-read', '--allow-write', ...args]
    : mode === 'eval'
      ? ['--eval', ...args]
      : args;
  const result = spawnSync(binary, runtimeArgs, {
    cwd: root,
    encoding: 'utf8'
  });

  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    process.stdout.write(result.stdout);
    throw new Error(`${runtime} exited with status ${result.status}`);
  }

  return result.stdout.trim();
};

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

try {
  execute('eval', [
    'import shuji from "./dist/index.js"; const values = await shuji("tests/fixtures/stretchy-with-sources.min.js.map", {}); if (values.length !== 1) process.exit(1);'
  ]);
  execute('run', [
    'dist/bin/shuji.js',
    '--output-dir',
    output,
    'tests/fixtures/stretchy-with-sources.min.js.map'
  ]);

  const extracted = path.join(
    output,
    'tests',
    'fixtures',
    'stretchy.js'
  );
  if (!readFileSync(extracted, 'utf8').includes('function')) {
    throw new Error(`${runtime} did not extract the expected source`);
  }

  console.log(`${runtime} package API and CLI probe passed`);
}
finally {
  rmSync(output, { recursive: true, force: true });
}
