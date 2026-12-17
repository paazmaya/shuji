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
import {
  execFile
} from 'node:child_process';

import tape from 'tape';

/* import pkg from '../package.json' assert { type: 'json' };*/
const packageFile = new URL('../package.json', import.meta.url);
const pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
const binary = pkg.bin[pkg.name];

tape('cli should output version number', (test) => {
  test.plan(1);

  execFile('node', [binary, '-V'], null, (error, stdout) => {
    if (error) {
      test.fail(error);
    }
    test.equals(stdout.trim(), pkg.version, 'Version is the same as in package.json');
  });

});

tape('cli should output help by default', (test) => {
  test.plan(1);

  execFile('node', [binary], null, (error, stdout) => {
    if (error) {
      test.fail(error);
    }
    test.ok(stdout.trim().indexOf('shuji [options] <file|directory>') !== -1, 'Help appeared');
  });

});

tape('cli should output help when requested', (test) => {
  test.plan(1);

  execFile('node', [binary, '--help'], null, (error, stdout) => {
    if (error) {
      test.fail(error);
    }
    test.ok(stdout.trim().indexOf('shuji [options] <file|directory>') !== -1, 'Help appeared');
  });

});

tape('cli should create folder for output', (test) => {
  test.plan(1);

  execFile('node', [binary, '-o', 'tmp/out', 'tests/fixtures', '-v', '-M', '.js'], null, (error, stdout) => {
    if (error) {
      test.fail(error);
    }
    test.ok(fs.existsSync('tmp/out'), 'Temporary out folder exists');
    // console.log(stdout);
  });

});

tape('cli should accept single JS file', (test) => {
  test.plan(3);

  execFile('node', [binary, '-v', '-M', '.js', '-o', 'tmp/command', 'tests/fixtures/stretchy-inline-sources.min.js'], null, (error) => {
    if (error) {
      test.fail(error);
    }
    test.ok(fs.existsSync('tmp/command'), 'Temporary out folder exists');
    test.ok(fs.existsSync('tmp/command/tests'), 'Temporary out folder exists');
    test.ok(fs.existsSync('tmp/command/tests/fixtures'), 'Temporary out folder exists');
  });

});

tape('cli should read match argument', (test) => {
  test.plan(1);

  execFile('node', [binary, '-o', 'tmp/inline', '-v', '--match', '\\.min\\.js$', 'tests/fixtures'], null, (error) => {
    if (error) {
      test.fail(error);
    }
    test.ok(fs.existsSync('tmp/inline'), 'Temporary inline folder exists');
  });

});

tape('cli should preserve folder structure', (test) => {
  test.plan(4);

  execFile('node', [binary, '-o', 'tmp/preserve-folder-structure', '-v', 'tests/fixtures/preserve-folder-structure.min.js.map', '--preserve'], null, (error) => {
    if (error) {
      test.fail(error);
    }
    test.ok(fs.existsSync('tmp/preserve-folder-structure'), 'Temporary preserve-folder-structure folder exists');
    test.ok(fs.existsSync('tmp/preserve-folder-structure/tests/fixtures/webpack/my-webpack-project/classes'), 'Temporary classes folder exists');
    test.ok(fs.existsSync('tmp/preserve-folder-structure/tests/fixtures/webpack/my-webpack-project/classes/person.js'), 'Temporary person.js exists');
    test.ok(fs.existsSync('tmp/preserve-folder-structure/tests/fixtures/webpack/my-webpack-project/index.js'), 'Temporary index.js exists');
  });

});

tape('cli should handle missing files and exit with code 1 when no valid files', (test) => {
  test.plan(2);

  execFile('node', [binary, '-o', 'tmp/nonexistent-out', 'nonexistent-file.js'], null, (error, stdout, stderr) => {
    test.ok(error, 'Should error on missing file');
    test.ok(stderr.includes('Error: File "nonexistent-file.js" not found'), 'Mentions missing file');
  });
});

tape('cli should output version with verbose flag', (test) => {
  test.plan(1);

  execFile('node', [binary, '-V', '-v'], null, (error, stdout) => {
    if (error) {
      test.fail(error);
    }
    test.ok(stdout.includes(`${pkg.name} v${pkg.version}`), 'Verbose version includes package name');
  });
});

tape('cli rejects invalid options', (test) => {
  test.plan(1);

  execFile('node', [binary, '--not-an-option'], null, (error, stdout, stderr) => {
    test.ok(error && stderr.includes('Invalid option'), 'Invalid option exits with an error');
  });
});
