import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import test from 'node:test';

const exec = promisify(execFile);
const packageMetadata = JSON.parse(fs.readFileSync('package.json', 'utf8')) as {
  name: string;
  version: string;
  bin: Record<string, string>;
};
const binary = packageMetadata.bin[packageMetadata.name] as string;
assert.ok(binary, 'Package binary is configured');
const temporaryDirectory = `tmp/cli-${process.pid}-${Date.now()}`;
fs.mkdirSync(temporaryDirectory, { recursive: true });

async function runCli(...args: string[]) {
  return exec(process.execPath, [binary, ...args], {
    cwd: process.cwd(),
    env: { ...process.env, FORCE_COLOR: '0' }
  });
}

test('outputs the package version', async () => {
  const { stdout } = await runCli('-V');
  assert.equal(stdout.trim(), packageMetadata.version);
});

test('outputs verbose version and help', async () => {
  assert.match((await runCli('-V', '-v')).stdout, new RegExp(`${packageMetadata.name} v${packageMetadata.version}`));
  assert.match((await runCli('--help')).stdout, /shuji \[options\] <file\|directory>/u);
  assert.match((await runCli()).stdout, /shuji \[options\] <file\|directory>/u);
});

test('rejects invalid options and match expressions', async () => {
  await assert.rejects(runCli('--not-an-option'), /Invalid option/u);
  await assert.rejects(runCli('--match', '[', 'tests/fixtures'), /Invalid match expression/u);
});

test('creates output directories and awaits all files', async () => {
  const input = `${temporaryDirectory}/inputs`;
  const output = `${temporaryDirectory}/output`;
  fs.mkdirSync(`${input}/one`, { recursive: true });
  fs.mkdirSync(`${input}/two`, { recursive: true });

  for (const [directory, source, contents] of [
    ['one', 'first.js', 'first'],
    ['two', 'second.js', 'second']
  ]) {
    fs.writeFileSync(`${input}/${directory}/bundle.js.map`, JSON.stringify({
      version: 3,
      sources: [source],
      names: [],
      mappings: '',
      sourcesContent: [contents]
    }));
  }

  await runCli('-o', output, input);
  assert.equal(fs.readFileSync(`${output}/${input}/one/first.js`, 'utf8'), 'first');
  assert.equal(fs.readFileSync(`${output}/${input}/two/second.js`, 'utf8'), 'second');
});

test('processes a single inline JavaScript file', async () => {
  const output = `${temporaryDirectory}/single`;
  const input = `${temporaryDirectory}/single-input.js`;
  const map = Buffer.from(JSON.stringify({
    version: 3,
    sources: ['inline.js'],
    names: [],
    mappings: '',
    sourcesContent: ['inline source']
  })).toString('base64');
  fs.writeFileSync(input, `console.log("built");\n//# sourceMappingURL=data:application/json;base64,${map}\n`);
  await runCli(
    '-v',
    '-M',
    '\\.js$',
    '-o',
    output,
    input
  );
  assert.equal(
    fs.readFileSync(`${output}/${temporaryDirectory}/inline.js`, 'utf8'),
    'inline source'
  );
});

test('preserves source folders', async () => {
  const output = `${temporaryDirectory}/preserve`;
  await runCli(
    '-o',
    output,
    'tests/fixtures/preserve-folder-structure.min.js.map',
    '--preserve'
  );
  assert.ok(fs.existsSync(
    `${output}/tests/fixtures/webpack/my-webpack-project/classes/person.js`
  ));
  assert.ok(fs.existsSync(
    `${output}/tests/fixtures/webpack/my-webpack-project/index.js`
  ));
});

test('returns a non-zero status for missing inputs', async () => {
  await assert.rejects(
    runCli('-o', `${temporaryDirectory}/missing`, 'nonexistent-file.js'),
    (error: unknown) => {
      const failure = error as { stderr: string };
      return failure.stderr.includes('Error: File "nonexistent-file.js" not found');
    }
  );
});

test('returns a non-zero status when one input is missing', async () => {
  await assert.rejects(runCli(
    '-o',
    `${temporaryDirectory}/mixed`,
    'tests/fixtures/stretchy-inline.css.map',
    'nonexistent-file.js'
  ));
});

test('ignores existing output files without overwriting them', async () => {
  const input = `${temporaryDirectory}/collision/bundle.js.map`;
  const output = `${temporaryDirectory}/collision-output`;
  fs.mkdirSync(`${temporaryDirectory}/collision`, { recursive: true });
  fs.writeFileSync(input, JSON.stringify({
    version: 3,
    sources: ['shared.js'],
    names: [],
    mappings: '',
    sourcesContent: ['new']
  }));
  fs.mkdirSync(`${output}/${temporaryDirectory}/collision`, { recursive: true });
  fs.writeFileSync(`${output}/${temporaryDirectory}/collision/shared.js`, 'existing');
  await runCli('-o', output, input);
  assert.equal(
    fs.readFileSync(`${output}/${temporaryDirectory}/collision/shared.js`, 'utf8'),
    'existing'
  );
});
