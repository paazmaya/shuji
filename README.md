# shuji (周氏)

> Reverse engineering JavaScript and CSS sources from sourcemaps

[![Node.js CI](https://github.com/paazmaya/shuji/actions/workflows/linting-and-unit-testing.yml/badge.svg)](https://github.com/paazmaya/shuji/actions/workflows/linting-and-unit-testing.yml)
[![codecov](https://codecov.io/gh/paazmaya/shuji/branch/main/graph/badge.svg)](https://codecov.io/gh/paazmaya/shuji)
[![FOSSA Status](https://app.fossa.io/api/projects/git%2Bgithub.com%2Fpaazmaya%2Fshuji.svg?type=shield)](https://app.fossa.io/projects/git%2Bgithub.com%2Fpaazmaya%2Fshuji?ref=badge_shield)

## Background for the project name

The name of the project is for honouring the legacy of a certain master from the Ryukyu archipelago who contributed to the martial arts that we today know as **karate** and **ryukyu kobujutsu**.

[Read more about why these martial arts are important for me at `karatejukka.fi`.](https://karatejukka.fi)

## Getting started

Install the `shuji` command line utility with [npm](https://www.npmjs.com/):

```sh
npm install --global shuji
```

Usage example:

```sh
shuji file.js.map -o folder
```

The default module export is the asynchronous `shuji` function. The published
package is strict TypeScript compiled as ESM JavaScript, declarations, and
source maps under `dist/`:

```js
import shuji from 'shuji';

const sources = await shuji('bundle.js.map', {
  preserve: false,
  verbose: false
});
```

The minimum supported version of [Node.js](https://nodejs.org/en/) is `24.12.0`.
The emitted ESM package can also be probed with compatible current Bun and Deno
runtimes. Deno must allow the filesystem reads and writes used by the command.

## Command line options

The output of `shuji --help` pretty much covers all the options:

```sh
shuji - Reverse engineering JavaScript and CSS sources from sourcemaps
Usage: shuji [options] <file|directory>

  -h, --help               Help and usage instructions
  -o, --output-dir String  Output directory - default: .
  -p, --preserve           Preserve sourcemap's original folder structure.
  -M, --match String       Regular expression for matching and filtering files -
                           default: \.map$
  -v, --verbose            Verbose output, will print which file is currently being
                           processed
  -V, --version            Version number

Version 0.8.0
```

## Testing

Test files are generated with [UglifyJS 3](https://www.npmjs.com/package/uglify-js) and
[`sass`](https://sass-lang.com/install)
by using files from the [stretchy](https://github.com/LeaVerou/stretchy) project,
with the following commands:

```sh
uglifyjs stretchy.js --compress --mangle \
 --output stretchy.min.js --source-map includeSources
mv stretchy.min.js.map stretchy-with-sources.min.js.map

uglifyjs stretchy.js --compress --mangle \
 --output stretchy.min.js --source-map "url=inline"
mv stretchy.min.js stretchy-inline-sources.min.js

uglifyjs stretchy.js --compress --mangle \
 --output stretchy.min.js --source-map "url=stretchy.min.js.map"

sass stretchy.scss:stretchy.css

sass stretchy.scss:stretchy-inline.css --embed-source-map
```

Production TypeScript is compiled with `npm run build`. Use
`npm run typecheck` for the strict production and test checks.
The generated `dist` directory is ignored by source control. Build before
packing or publishing; `.npmignore` preserves `dist` in the npm package while
the `files` allowlist keeps source and tests out.

Unit tests use TypeScript with Node's built-in test runner and can be executed
with `npm test`. Tests exercise inline and external maps, traversal protection
(including Windows separators), output collisions, and awaited CLI completion.
Code coverage is inspected with [`c8`](https://github.com/bcoe/c8) and
enforced with `npm run coverage` at 99% lines, statements, and functions.

```sh
npm run lint
npm run typecheck
npm test
npm run coverage
npm run build
npm pack --dry-run
npm run probe:runtimes
```

The emitted package and CLI are release-tested on Node.js 24.12+, Bun 1.4.5+,
and Deno 2.9.10+. Deno receives read/write permission for source maps and
temporary output directories during the compatibility probe.

## Releasing

The repository uses `ignore-scripts=true`, so lifecycle scripts are not relied
on during install or publish. Before publishing:

1. Update the package version and this changelog.
2. Run `npm ci --ignore-scripts`, `npm run typecheck`, `npm run lint`,
   `npm test`, `npm run coverage`, and `npm run probe:runtimes`.
3. Run `npm run build` explicitly, then run
   `npm pack --pack-destination <temporary-directory>`.
4. Inspect the archive for `dist/index.js`, declarations/maps, and executable
   `dist/bin/shuji.js`.
5. Publish the verified artifact with `npm publish --ignore-scripts`.

`prepack` is a safeguard when lifecycle scripts are deliberately enabled; do
not rely on it with the committed npm configuration.

## Contributing

["A Beginner's Guide to Open Source: The Best Advice for Making your First Contribution"](https://www.erikaheidi.com/blog/a-beginners-guide-to-open-source-the-best-advice-for-making-your-first-contribution/).

[Also there is a blog post about "45 Github Issues Dos and Don’ts"](https://davidwalsh.name/45-github-issues-dos-donts).

Linting is done with [Oxlint](https://oxc.rs/docs/guide/usage/linter.html) and
can be executed with `npm run lint`. Production and test source is TypeScript;
the `dist/` directory is generated and should not be edited directly.

Please note that any features or changed will not be merged without working unit tests.

## Version history

[Changes happening across different versions and upcoming changes are tracked in the `CHANGELOG.md` file.](CHANGELOG.md)

## License

Copyright (c) [Juga Paazmaya](https://paazmaya.fi) <paazmaya@yahoo.com>

Licensed under [the MIT license](./LICENSE).

[![FOSSA Status](https://app.fossa.io/api/projects/git%2Bgithub.com%2Fpaazmaya%2Fshuji.svg?type=large)](https://app.fossa.io/projects/git%2Bgithub.com%2Fpaazmaya%2Fshuji?ref=badge_large)
