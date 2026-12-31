#!/usr/bin/env node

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

import optionator from 'optionator';

import shuji from '../index.js';
import findFiles from '../lib/find-files.js';
import writeSources from '../lib/write-sources.js';

interface PackageMetadata {
  name: string;
  version: string;
  description: string;
}

interface CommandOptions {
  _: string[];
  help: boolean;
  version: boolean;
  verbose: boolean;
  outputDir: string;
  preserve: boolean;
  match: string;
}

const packageFile = new URL('../../package.json', import.meta.url);
const pkg = JSON.parse(
  fs.readFileSync(packageFile, 'utf8')
) as PackageMetadata;

const optsParser = optionator({
  prepend: `Usage: ${pkg.name} [options] <file|directory>`,
  append: `Version ${pkg.version}`,
  options: [
    {
      option: 'help',
      alias: 'h',
      type: 'Boolean',
      default: false,
      description: 'Help and usage instructions'
    },
    {
      option: 'version',
      alias: 'V',
      type: 'Boolean',
      default: false,
      description: 'Version number'
    },
    {
      option: 'verbose',
      alias: 'v',
      type: 'Boolean',
      default: false,
      description: 'Verbose output, will print which file is currently being processed'
    },
    {
      option: 'output-dir',
      alias: 'o',
      type: 'String',
      default: '.',
      description: 'Output directory'
    },
    {
      option: 'preserve',
      alias: 'p',
      type: 'Boolean',
      default: false,
      description: 'Preserve the original folder structure under the current directory'
    },
    {
      option: 'match',
      alias: 'M',
      type: 'String',
      default: '\\.map$',
      description: 'Regular expression for matching and filtering files'
    }
  ]
}) as {
  parse(arguments_: readonly string[]): CommandOptions;
  generateHelp(): string;
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function outputDirectoryFor(outputRoot: string, inputFilepath: string): string {
  const relativeInput = path.relative(process.cwd(), path.resolve(inputFilepath));
  const relativeDirectory = path.dirname(relativeInput);

  if (relativeDirectory === '..' ||
      relativeDirectory.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relativeDirectory)) {
    return outputRoot;
  }
  return path.join(outputRoot, relativeDirectory);
}

export async function runCli(argv: readonly string[] = process.argv): Promise<number> {
  let opts: CommandOptions;
  try {
    opts = optsParser.parse(argv);
  }
  catch (error) {
    console.error(message(error));
    return 1;
  }

  if (opts.version) {
    console.log(`${opts.verbose ? `${pkg.name} v` : ''}${pkg.version}`);
    return 0;
  }

  console.log(`${pkg.name} - ${pkg.description}`);
  if (opts.help || opts._.length === 0) {
    console.log(optsParser.generateHelp());
    return 0;
  }

  let matcher: RegExp;
  try {
    matcher = new RegExp(opts.match, 'u');
  }
  catch (error) {
    console.error(`Invalid match expression: ${message(error)}`);
    return 1;
  }

  const fileList: string[] = [];
  let hadInputError = false;
  for (const item of opts._) {
    if (!fs.existsSync(item)) {
      console.error(`Error: File "${item}" not found`);
      hadInputError = true;
      continue;
    }
    fileList.push(...findFiles(item, matcher));
  }

  if (opts.verbose) {
    console.log(`Going to process total of ${fileList.length} files`);
  }
  if (fileList.length === 0) {
    console.error('Error: No valid input files given');
    return 1;
  }

  const outputDir = path.resolve(opts.outputDir);
  if (opts.verbose) {
    console.log(`Outputting to directory "${outputDir}"`);
  }

  fs.mkdirSync(outputDir, { recursive: true });

  let hadProcessingError = false;
  for (const inputFilepath of fileList) {
    try {
      const sourceFiles = await shuji(inputFilepath, opts);
      if (sourceFiles.length === 0) {
        hadProcessingError = true;
      }
      const outdir = outputDirectoryFor(outputDir, inputFilepath);
      fs.mkdirSync(outdir, { recursive: true });

      for (const [filename, content] of sourceFiles) {
        if (!writeSources(filename, content, outdir, opts)) {
          // Existing output collisions are intentionally non-fatal.
          if (!fs.existsSync(path.resolve(outdir, filename))) {
            hadProcessingError = true;
          }
        }
      }
    }
    catch (error) {
      console.error(`Error while processing "${inputFilepath}": ${message(error)}`);
      hadProcessingError = true;
    }
  }

  return hadInputError || hadProcessingError ? 1 : 0;
}

try {
  process.exitCode = await runCli();
}
catch (error) {
  console.error(`Error: ${message(error)}`);
  process.exitCode = 1;
}
